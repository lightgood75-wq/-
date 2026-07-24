import { BotConfig } from '../types/bot';

export const INITIAL_BOT_CONFIG: BotConfig = {
  name: 'ربات هوشمند تلگرام (AI Assistant)',
  username: 'MySmartAIBot',
  token: '',
  webhookUrl: '',
  aiEnabled: true,
  aiSystemPrompt: `شما یک دستیار هوشمند و بسیار مؤدب تلگرام هستید.
وظیفه شما پاسخگویی سریع، خلاصه، دقیق و محترمانه به کاربران است.
زبان اصلی پاسخگویی شما فارسی باشد مگر اینکه کاربر به زبان دیگری پیام بدهد.
از ایموجی‌های مناسب در پاسخ‌ها استفاده کنید.`,
  aiModel: 'gemini-3.6-flash',
  welcomeMessage: `سلام {first_name} عزیز! 👋
به ربات هوشمند ما خوش آمدید.

من می‌توانم به سوالات شما پاسخ دهم، راهنمایی‌تان کنم و دستورات مختلف را اجرا کنم.

برای مشاهده راهنما عبارت /help را ارسال کنید.`,
  defaultFallbackType: 'ai',
  defaultFallbackText: 'متأسفانه متوجه منظور شما نشدم. لطفا مجددا تلاش کنید یا از دستور /help استفاده کنید.',
  commands: [
    {
      id: 'cmd-start',
      command: '/start',
      description: 'شروع کار با ربات و دریافت پیام خوش‌آمدگویی',
      responseType: 'text',
      responseText: `سلام {first_name} عزیز! 👋
به ربات هوشمند ما خوش آمدید.

چطور می‌توانم به شما کمک کنم؟ می‌توانید از من سوال بپرسید یا دکمه‌های زیر را لمس کنید:`,
      enabled: true,
      buttons: [
        [
          { id: 'btn-1', text: '🤖 سوال از هوش مصنوعی', type: 'callback', value: 'ask_ai_intro' },
          { id: 'btn-2', text: '📋 فهرست خدمات', type: 'callback', value: 'show_services' },
        ],
        [
          { id: 'btn-3', text: '🌐 وب‌سایت ما', type: 'url', value: 'https://telegram.org' },
          { id: 'btn-4', text: '📞 پشتیبانی', type: 'callback', value: 'contact_support' },
        ],
      ],
    },
    {
      id: 'cmd-help',
      command: '/help',
      description: 'راهنمای استفاده از ربات و لیست دستورات',
      responseType: 'text',
      responseText: `📖 **راهنمای ربات:**

🔹 /start - شروع ربات و منوی اصلی
🔹 /help - دریافت این راهنما
🔹 /ai - پرسش مستقیم از هوش مصنوعی Gemini
🔹 /price - لیست قیمت‌ها و اشتراک‌ها
🔹 /about - درباره ما و راه‌های ارتباطی

💡 همچنین می‌توانید هر سوالی دارید مستقیماً ارسال کنید تا هوش مصنوعی پاسخ دهد!`,
      enabled: true,
      buttons: [
        [
          { id: 'btn-h1', text: '❓ پشتیبانی زنده', type: 'callback', value: 'contact_support' }
        ]
      ]
    },
    {
      id: 'cmd-price',
      command: '/price',
      description: 'مشاهده تعرفه‌ها و لیست قیمت خدمات',
      responseType: 'text',
      responseText: `💎 **تعرفه‌های ویژه ربات:**

1️⃣ **پلن برنزی (رایگان):**
• ۵۰ پاسخ در روز
• دسترسی به مدل استاندارد

2️⃣ **پلن طلایی (پرمیوم):**
• پاسخگویی نامحدود
• سرعت بالا + هوش مصنوعی Gemini
• پشتیبانی اختصاصی 24/7

برای ارتقا به پشتیبانی پیام دهید.`,
      enabled: true,
      buttons: [
        [
          { id: 'btn-p1', text: '💳 خرید اشتراک', type: 'callback', value: 'buy_subscription' }
        ]
      ]
    },
    {
      id: 'cmd-about',
      command: '/about',
      description: 'درباره مجموعه و راه‌های ارتباطی',
      responseType: 'text',
      responseText: `ℹ️ **درباره ما:**

این ربات با استفاده از استودیوی پیشرفته طراحی ربات تلگرام ساخته شده است.
طراحی شده با بهره‌گیری از مدل‌های پیشرفته هوش مصنوعی گوگل (Gemini).

ارتباط با ما: @SupportAdmin`,
      enabled: true,
    }
  ],
  keywordRules: [
    {
      id: 'kw-1',
      keywords: ['سلام', 'درود', 'سلام علیکم', 'hello', 'hi'],
      matchType: 'contains',
      responseType: 'text',
      responseText: 'سلام دوست عزیز! 👋 چطور می‌تونم کمکتون کنم؟',
      enabled: true,
    },
    {
      id: 'kw-2',
      keywords: ['قیمت', 'خرید', 'تعرفه', 'price'],
      matchType: 'contains',
      responseType: 'text',
      responseText: 'برای مشاهده تعرفه‌ها و مشخصات پلن‌ها لطفاً دستور /price را ارسال کنید یا دکمه زیر را بزنید.',
      enabled: true,
    },
    {
      id: 'kw-3',
      keywords: ['پشتیبانی', 'ارتباط', 'support'],
      matchType: 'contains',
      responseType: 'text',
      responseText: '📞 تیم پشتیبانی ما آماده پاسخگویی به شماست. آیدی پشتیبانی: @SupportAdmin',
      enabled: true,
    }
  ],
};
