import { Router, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { dbService } from '../services/dbService.js';
import { pasarguardService } from '../services/pasarguardService.js';
import { smsService } from '../services/smsService.js';
import { processIncomingUserMessage, processButtonClick } from '../services/botEngine.js';
import { INITIAL_BOT_CONFIG } from '../utils/defaultBotConfig.js';

export const apiRouter = Router();

// Store logs in memory for recent inspection
const logBuffer: Array<{
  id: string;
  timestamp: string;
  level: 'info' | 'success' | 'warn' | 'error';
  type: string;
  message: string;
  details?: any;
}> = [];

function addLog(level: 'info' | 'success' | 'warn' | 'error', type: string, message: string, details?: any) {
  const entry = {
    id: 'log-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
    timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    level,
    type,
    message,
    details,
  };
  logBuffer.unshift(entry);
  if (logBuffer.length > 200) logBuffer.pop();
  return entry;
}

// 1. Test Telegram Token
apiRouter.post('/telegram/test-token', async (req: Request, res: Response) => {
  try {
    const { token } = req.body;
    if (!token || typeof token !== 'string') {
      return res.status(400).json({ ok: false, error: 'Token is required' });
    }

    const response = await fetch(`https://api.telegram.org/bot${token}/getMe`);
    const data = await response.json();

    if (data.ok) {
      addLog('success', 'telegram_api', `توکن ربات @${data.result.username} با موفقیت تایید شد.`);
      return res.json({ ok: true, result: data.result });
    } else {
      addLog('error', 'telegram_api', `خطا در تایید توکن: ${data.description}`);
      return res.status(400).json({ ok: false, error: data.description || 'Invalid token' });
    }
  } catch (err: any) {
    addLog('error', 'telegram_api', `خطای شبکه هنگام ارتباط با تلگرام: ${err.message}`);
    return res.status(500).json({ ok: false, error: err.message || 'Internal error' });
  }
});

// 2. Set Webhook
apiRouter.post('/telegram/set-webhook', async (req: Request, res: Response) => {
  try {
    const { token, webhookUrl } = req.body;
    if (!token || !webhookUrl) {
      return res.status(400).json({ ok: false, error: 'Token and webhookUrl are required' });
    }

    const targetUrl = `${webhookUrl.replace(/\/$/, '')}/api/telegram/webhook`;
    const response = await fetch(`https://api.telegram.org/bot${token}/setWebhook?url=${encodeURIComponent(targetUrl)}`);
    const data = await response.json();

    if (data.ok) {
      addLog('success', 'webhook', `وب‌هوک با موفقیت روی آدرس تنظیم شد: ${targetUrl}`);
      return res.json({ ok: true, result: data.result, targetUrl });
    } else {
      addLog('error', 'webhook', `خطا در تنظیم وب‌هوک: ${data.description}`);
      return res.status(400).json({ ok: false, error: data.description });
    }
  } catch (err: any) {
    addLog('error', 'webhook', `خطای شبکه وب‌هوک: ${err.message}`);
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// 3. Get Webhook Info
apiRouter.post('/telegram/get-webhook-info', async (req: Request, res: Response) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ ok: false, error: 'Token required' });

    const response = await fetch(`https://api.telegram.org/bot${token}/getWebhookInfo`);
    const data = await response.json();

    if (data.ok) {
      return res.json({ ok: true, result: data.result });
    } else {
      return res.status(400).json({ ok: false, error: data.description });
    }
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// 4. Send Direct Message via Telegram Bot API
apiRouter.post('/telegram/send-message', async (req: Request, res: Response) => {
  try {
    const { token, chatId, text, parseMode, replyMarkup } = req.body;
    if (!token || !chatId || !text) {
      return res.status(400).json({ ok: false, error: 'token, chatId and text are required' });
    }

    const payload: any = {
      chat_id: chatId,
      text: text,
      parse_mode: parseMode || 'Markdown',
    };
    if (replyMarkup) {
      payload.reply_markup = replyMarkup;
    }

    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await response.json();

    if (data.ok) {
      addLog('info', 'telegram_api', `پیام با موفقیت به چت ${chatId} ارسال شد.`);
      return res.json({ ok: true, result: data.result });
    } else {
      addLog('error', 'telegram_api', `خطا در ارسال پیام به تلگرام: ${data.description}`);
      return res.status(400).json({ ok: false, error: data.description });
    }
  } catch (err: any) {
    addLog('error', 'telegram_api', `خطا در ارسال پیام: ${err.message}`);
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// 5. Telegram Webhook Receiver (Processes live updates from Telegram servers)
apiRouter.post('/telegram/webhook', async (req: Request, res: Response) => {
  const update = req.body;
  addLog('info', 'webhook', `دریافت آپدیت جدید از تلگرام: ${update.update_id || 'ناشناس'}`, update);

  try {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;

    // A. Handle Incoming Message
    if (update.message && update.message.text) {
      const chatId = update.message.chat.id;
      const userText = update.message.text;
      const firstName = update.message.from?.first_name || 'کاربر';
      const username = update.message.from?.username;

      const result = await processIncomingUserMessage(
        userText,
        INITIAL_BOT_CONFIG,
        [],
        { telegramId: chatId.toString(), firstName, username }
      );

      // If token exists, reply to user on Telegram
      if (botToken) {
        let inlineKeyboard = undefined;
        if (result.replyMessage.buttons) {
          inlineKeyboard = {
            inline_keyboard: result.replyMessage.buttons.map((row) =>
              row.map((b) => ({
                text: b.text,
                ...(b.type === 'url' ? { url: b.value } : { callback_data: b.value }),
              }))
            ),
          };
        }

        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: result.replyMessage.text,
            parse_mode: 'Markdown',
            reply_markup: inlineKeyboard,
          }),
        });
      }
    }

    // B. Handle Callback Query (Button Clicks)
    if (update.callback_query) {
      const cb = update.callback_query;
      const chatId = cb.message.chat.id;
      const callbackData = cb.data;
      const firstName = cb.from?.first_name || 'کاربر';

      const replyMsg = await processButtonClick(
        { id: 'btn-' + Date.now(), text: 'دکمه', type: 'callback', value: callbackData },
        INITIAL_BOT_CONFIG,
        { telegramId: chatId.toString(), firstName }
      );

      if (botToken) {
        let inlineKeyboard = undefined;
        if (replyMsg.buttons) {
          inlineKeyboard = {
            inline_keyboard: replyMsg.buttons.map((row) =>
              row.map((b) => ({
                text: b.text,
                ...(b.type === 'url' ? { url: b.value } : { callback_data: b.value }),
              }))
            ),
          };
        }

        // Answer callback query to remove spinner
        await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ callback_query_id: cb.id }),
        });

        // Send reply message
        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: replyMsg.text,
            parse_mode: 'Markdown',
            reply_markup: inlineKeyboard,
          }),
        });
      }
    }
  } catch (err: any) {
    addLog('error', 'webhook', `خطا در پردازش وب‌هوک: ${err.message}`);
  }

  // Return HTTP 200 OK immediately
  res.status(200).send('OK');
});

// 5b. Simulator Process Message Endpoint
apiRouter.post('/bot/process-message', async (req: Request, res: Response) => {
  try {
    const { userText, config, conversationHistory, userInfo } = req.body;
    const result = await processIncomingUserMessage(
      userText || '',
      config || INITIAL_BOT_CONFIG,
      conversationHistory || [],
      userInfo || { firstName: 'کاربر' }
    );
    return res.json({ ok: true, result });
  } catch (err: any) {
    addLog('error', 'bot_engine', `خطا در پردازش پیام شبیه‌ساز: ${err.message}`);
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// 5c. Simulator Process Button Endpoint
apiRouter.post('/bot/process-button', async (req: Request, res: Response) => {
  try {
    const { button, config, userInfo } = req.body;
    const replyMessage = await processButtonClick(
      button,
      config || INITIAL_BOT_CONFIG,
      userInfo || { firstName: 'کاربر' }
    );
    return res.json({ ok: true, replyMessage });
  } catch (err: any) {
    addLog('error', 'bot_engine', `خطا در پردازش کلیک دکمه شبیه‌ساز: ${err.message}`);
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// 6. Gemini AI Generation Endpoint
apiRouter.post('/ai/chat', async (req: Request, res: Response) => {
  try {
    const { userMessage, systemPrompt, conversationHistory } = req.body;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        ok: false,
        error: 'کلید GEMINI_API_KEY در سرور یافت نشد. لطفاً آن را در بخش Secrets اضافه کنید.',
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    let fullPrompt = userMessage;
    if (conversationHistory && Array.isArray(conversationHistory) && conversationHistory.length > 0) {
      const historyFormatted = conversationHistory
        .map((m) => `${m.sender === 'user' ? 'User' : 'Bot'}: ${m.text}`)
        .join('\n');
      fullPrompt = `سابقه گفتگو:\n${historyFormatted}\n\nپیام جدید کاربر: ${userMessage}`;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: fullPrompt,
      config: {
        systemInstruction: systemPrompt || 'شما یک دستیار هوشمند تلگرام هستید.',
      },
    });

    const replyText = response.text || 'متأسفانه پاسخی تولید نشد.';
    addLog('info', 'ai', 'پاسخ هوش مصنوعی Gemini با موفقیت تولید شد.');
    return res.json({ ok: true, text: replyText });
  } catch (err: any) {
    addLog('error', 'ai', `خطای پردازش هوش مصنوعی: ${err.message}`);
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// 7. Auto-Generate Bot Setup / Commands with AI
apiRouter.post('/ai/generate-commands', async (req: Request, res: Response) => {
  try {
    const { userRequirement } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ ok: false, error: 'GEMINI_API_KEY not configured' });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const prompt = `شما یک طراح ارشد ربات‌های تلگرام برای سیستم مدیریت فروش پاسارگارد هستید.
بر اساس درخواست زیر از کاربر، یک آرایه JSON شامل دستورات پیشنهادی ربات و قانون‌های کلمات کلیدی تولید کنید.

درخواست کاربر:
"${userRequirement}"

پاسخ شما باید **صرفاً یک شیء JSON معتبر** بدون مارک‌داون به فرمت زیر باشد:
{
  "botName": "نام پیشنهادی ربات",
  "aiSystemPrompt": "دستورالعمل سیستم برای هوش مصنوعی",
  "commands": [
    {
      "command": "/start",
      "description": "توضیح دستور",
      "responseText": "متن پاسخ"
    }
  ],
  "keywordRules": [
    {
      "keywords": ["کلمه۱", "کلمه۲"],
      "responseText": "پاسخ"
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text || '{}';
    const parsed = JSON.parse(text);
    return res.json({ ok: true, data: parsed });
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// 8. Pasarguard Admin & Panel API Endpoints
apiRouter.get('/pasarguard/settings', (req: Request, res: Response) => {
  res.json({ ok: true, settings: dbService.getSettings() });
});

apiRouter.post('/pasarguard/settings', (req: Request, res: Response) => {
  const updated = dbService.updateSettings(req.body);
  addLog('success', 'pasarguard', 'تنظیمات سرور پاسارگارد به‌روزرسانی شد.');
  res.json({ ok: true, settings: updated });
});

apiRouter.post('/pasarguard/test-connection', async (req: Request, res: Response) => {
  const result = await pasarguardService.testConnection();
  if (result.ok) {
    addLog('success', 'pasarguard', result.message);
    res.json({ ok: true, message: result.message });
  } else {
    addLog('error', 'pasarguard', `خطا در تست پاسارگارد: ${result.message}`);
    res.status(400).json({ ok: false, error: result.message });
  }
});

apiRouter.get('/pasarguard/plans', (req: Request, res: Response) => {
  res.json({ ok: true, plans: dbService.getAllPlans() });
});

apiRouter.post('/pasarguard/plans', (req: Request, res: Response) => {
  const plan = dbService.savePlan(req.body);
  addLog('info', 'pasarguard', `پلن ${plan.title} ذخیره شد.`);
  res.json({ ok: true, plan });
});

apiRouter.delete('/pasarguard/plans/:id', (req: Request, res: Response) => {
  dbService.deletePlan(req.params.id);
  res.json({ ok: true });
});

apiRouter.get('/pasarguard/coupons', (req: Request, res: Response) => {
  res.json({ ok: true, coupons: dbService.getAllCoupons() });
});

apiRouter.post('/pasarguard/coupons', (req: Request, res: Response) => {
  const coupon = dbService.saveCoupon(req.body);
  res.json({ ok: true, coupon });
});

apiRouter.get('/pasarguard/subscriptions', (req: Request, res: Response) => {
  res.json({ ok: true, subscriptions: dbService.getAllSubscriptions() });
});

apiRouter.get('/pasarguard/transactions', (req: Request, res: Response) => {
  res.json({ ok: true, transactions: dbService.getAllTransactions() });
});

apiRouter.post('/pasarguard/transactions/approve', (req: Request, res: Response) => {
  const { id } = req.body;
  const approved = dbService.approveTransaction(id);
  if (approved) {
    addLog('success', 'wallet', `تراکنش ${id} تایید شد و حساب کاربر شارژ گردید.`);
    res.json({ ok: true, transaction: approved });
  } else {
    res.status(400).json({ ok: false, error: 'تراکنش یافت نشد یا قبلاً پردازش شده است.' });
  }
});

apiRouter.post('/pasarguard/transactions/reject', (req: Request, res: Response) => {
  const { id } = req.body;
  const rejected = dbService.rejectTransaction(id);
  if (rejected) {
    addLog('warn', 'wallet', `تراکنش ${id} رد شد.`);
    res.json({ ok: true, transaction: rejected });
  } else {
    res.status(400).json({ ok: false, error: 'تراکنش یافت نشد.' });
  }
});

// 9. Fetch Live Logs
apiRouter.get('/logs', (req: Request, res: Response) => {
  res.json({ ok: true, logs: logBuffer });
});
