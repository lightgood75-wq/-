import { BotConfig, ChatMessage, InlineButton } from '../types/bot';
import { dbService } from './dbService';
import { pasarguardService } from './pasarguardService';
import { smsService } from './smsService';

export interface ProcessMessageResult {
  replyMessage: ChatMessage;
  matchedRule?: 'command' | 'keyword' | 'button' | 'ai' | 'fallback' | 'pasarguard';
}

// Temporary user step state tracking
const userSessionState: Record<string, { step: string; data: Record<string, any> }> = {};

export async function processIncomingUserMessage(
  userText: string,
  config: BotConfig,
  conversationHistory: ChatMessage[] = [],
  userInfo: { telegramId?: string; firstName: string; username?: string } = { firstName: 'کاربر' }
): Promise<ProcessMessageResult> {
  const telegramId = userInfo.telegramId || 'simulated-user-123';
  const trimmedText = userText.trim();
  const lowerText = trimmedText.toLowerCase();
  const now = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });

  // Get or initialize user in DB
  const dbUser = dbService.getOrCreateUser(telegramId, userInfo.firstName, userInfo.username);

  // Check active session step for conversational flows
  const currentSession = userSessionState[telegramId];

  if (currentSession) {
    // 1. Coupon input step during purchase flow
    if (currentSession.step === 'awaiting_coupon') {
      const couponCode = trimmedText.toUpperCase();
      const coupon = dbService.getCouponByCode(couponCode);

      if (coupon && coupon.isActive && coupon.currentUses < coupon.maxUses) {
        currentSession.data.coupon = coupon;
        delete userSessionState[telegramId];

        const plan = dbService.getPlanById(currentSession.data.planId);
        const originalPrice = plan?.priceTomans || 0;
        const discountAmount = Math.round((originalPrice * coupon.discountPercent) / 100);
        const finalPrice = originalPrice - discountAmount;

        const keyboard: InlineButton[][] = [
          [
            { id: 'pay-w', text: `💳 پرداخت از کیف پول (${finalPrice.toLocaleString('fa-IR')} تومان)`, type: 'callback', value: `pay_buy_wallet:${plan?.id}:${coupon.id}` },
          ],
          [
            { id: 'pay-c', text: '🏦 دریافت شماره کارت جهت واریز', type: 'callback', value: `pay_buy_card:${plan?.id}:${coupon.id}` },
          ],
        ];

        return {
          replyMessage: {
            id: 'bot-' + Date.now(),
            sender: 'bot',
            text: `🎉 **کد تخفیف ${coupon.code} اعمال شد!**\n\n` +
              `🔹 درصد تخفیف: ${coupon.discountPercent}%\n` +
              `🔹 مبلغ اولیه: ${originalPrice.toLocaleString('fa-IR')} تومان\n` +
              `🔹 مبلغ نهایی: **${finalPrice.toLocaleString('fa-IR')} تومان**\n\n` +
              `لطفاً روش پرداخت را انتخاب نمایید:`,
            buttons: keyboard,
            timestamp: now,
          },
          matchedRule: 'pasarguard',
        };
      } else {
        return {
          replyMessage: {
            id: 'bot-' + Date.now(),
            sender: 'bot',
            text: `❌ کد تخفیف "${couponCode}" نامعتبر است یا منقضی شده است. لطفا مجددا ارسال کنید یا /cancel را بزنید.`,
            timestamp: now,
          },
          matchedRule: 'pasarguard',
        };
      }
    }

    // 2. Phone input step for SMS Verification
    if (currentSession.step === 'awaiting_phone') {
      delete userSessionState[telegramId];
      const smsRes = await smsService.sendOtp(trimmedText, telegramId);

      if (smsRes.ok) {
        userSessionState[telegramId] = { step: 'awaiting_otp', data: { phone: trimmedText } };
        return {
          replyMessage: {
            id: 'bot-' + Date.now(),
            sender: 'bot',
            text: `📩 ${smsRes.message}\n\nلطفاً کد ۵ رقمی دریافتی را وارد کنید:`,
            timestamp: now,
          },
          matchedRule: 'pasarguard',
        };
      } else {
        return {
          replyMessage: {
            id: 'bot-' + Date.now(),
            sender: 'bot',
            text: `❌ ${smsRes.message}`,
            timestamp: now,
          },
          matchedRule: 'pasarguard',
        };
      }
    }

    // 3. OTP verification step
    if (currentSession.step === 'awaiting_otp') {
      const otpVerify = smsService.verifyOtp(telegramId, trimmedText);
      delete userSessionState[telegramId];

      return {
        replyMessage: {
          id: 'bot-' + Date.now(),
          sender: 'bot',
          text: otpVerify.ok ? `✅ ${otpVerify.message}` : `❌ ${otpVerify.message}`,
          timestamp: now,
        },
        matchedRule: 'pasarguard',
      };
    }

    // 4. Wallet deposit amount input step
    if (currentSession.step === 'awaiting_charge_amount') {
      const amount = parseInt(trimmedText.replace(/[^0-9]/g, ''), 10);
      delete userSessionState[telegramId];

      if (isNaN(amount) || amount < 10000) {
        return {
          replyMessage: {
            id: 'bot-' + Date.now(),
            sender: 'bot',
            text: '❌ حداقل مبلغ شارژ ۱۰,۰۰۰ تومان می‌باشد.',
            timestamp: now,
          },
          matchedRule: 'pasarguard',
        };
      }

      const settings = dbService.getSettings();
      dbService.addTransaction({
        userTelegramId: telegramId,
        amountTomans: amount,
        type: 'deposit',
        description: `درخواست شارژ کیف پول به مبلغ ${amount.toLocaleString('fa-IR')} تومان`,
        status: 'pending',
      });

      return {
        replyMessage: {
          id: 'bot-' + Date.now(),
          sender: 'bot',
          text: `💳 **مشخصات واریز کارت به کارت:**\n\n` +
            `🔹 مبلغ قابل واریز: **${amount.toLocaleString('fa-IR')} تومان**\n` +
            `🔹 شماره کارت: \`${settings.cardNumber}\`\n` +
            `🔹 بنام: **${settings.cardHolder}**\n\n` +
            `پس از واریز، شماره پیگیری یا تصویر فیش خود را ارسال نمایید تا حساب شما شارژ شود.`,
          timestamp: now,
        },
        matchedRule: 'pasarguard',
      };
    }
  }

  // Handle Specific MirzaBot Pasarguard Commands
  if (lowerText === '/buy' || lowerText === 'خرید اشتراک' || lowerText === '🛒 خرید اشتراک') {
    return handleBuyCommand(telegramId, now);
  }

  if (lowerText === '/my_services' || lowerText === 'اشتراک‌های من' || lowerText === '📋 اشتراک‌های من') {
    return handleMyServicesCommand(telegramId, now);
  }

  if (lowerText === '/renew' || lowerText === 'تمدید اشتراک' || lowerText === '🔄 تمدید اشتراک') {
    return handleRenewCommand(telegramId, now);
  }

  if (lowerText === '/topup' || lowerText === 'خرید حجم اضافه' || lowerText === '⚡ خرید حجم اضافه') {
    return handleTopUpCommand(telegramId, now);
  }

  if (lowerText === '/reset_link' || lowerText === 'تغییر لینک اشتراک' || lowerText === '🔗 تغییر لینک اشتراک') {
    return handleResetLinkCommand(telegramId, now);
  }

  if (lowerText === '/wallet' || lowerText === 'کیف پول' || lowerText === '💰 کیف پول') {
    return handleWalletCommand(telegramId, now);
  }

  if (lowerText === '/verify_phone' || lowerText === 'تایید شماره همراه') {
    userSessionState[telegramId] = { step: 'awaiting_phone', data: {} };
    return {
      replyMessage: {
        id: 'bot-' + Date.now(),
        sender: 'bot',
        text: '📱 لطفاً شماره موبایل خود را وارد کنید (مثال: 09123456789):',
        timestamp: now,
      },
      matchedRule: 'pasarguard',
    };
  }

  // Fallback to configured bot commands
  for (const cmd of config.commands) {
    if (!cmd.enabled) continue;
    const cmdTrigger = cmd.command.trim().toLowerCase();

    if (lowerText === cmdTrigger || lowerText.startsWith(cmdTrigger + ' ')) {
      let responseText = cmd.responseText || '';
      responseText = responseText.replace(/\{first_name\}/g, userInfo.firstName);

      return {
        replyMessage: {
          id: 'bot-' + Date.now(),
          sender: 'bot',
          text: responseText,
          buttons: cmd.buttons || getMainMenuButtons(),
          timestamp: now,
        },
        matchedRule: 'command',
      };
    }
  }

  // Keyword Auto-Reply
  for (const rule of config.keywordRules) {
    if (!rule.enabled) continue;
    const isMatch = rule.keywords.some((kw) => lowerText.includes(kw.trim().toLowerCase()));

    if (isMatch && rule.responseText) {
      let text = rule.responseText.replace(/\{first_name\}/g, userInfo.firstName);
      return {
        replyMessage: {
          id: 'bot-' + Date.now(),
          sender: 'bot',
          text,
          timestamp: now,
        },
        matchedRule: 'keyword',
      };
    }
  }

  // AI Fallback
  if (config.aiEnabled) {
    try {
      const aiReply = await callGeminiAi(trimmedText, config.aiSystemPrompt, conversationHistory);
      return {
        replyMessage: {
          id: 'bot-' + Date.now(),
          sender: 'bot',
          text: aiReply,
          buttons: getMainMenuButtons(),
          timestamp: now,
        },
        matchedRule: 'ai',
      };
    } catch (err) {
      console.error('AI error fallback:', err);
    }
  }

  // Standard Fallback
  return {
    replyMessage: {
      id: 'bot-' + Date.now(),
      sender: 'bot',
      text: config.defaultFallbackText || 'پیام شما دریافت شد. لطفاً از منوی اصلی استفاده کنید.',
      buttons: getMainMenuButtons(),
      timestamp: now,
    },
    matchedRule: 'fallback',
  };
}

// Main Navigation Keyboard
function getMainMenuButtons(): InlineButton[][] {
  return [
    [
      { id: 'btn-m1', text: '🛒 خرید اشتراک جدید', type: 'callback', value: 'cmd_buy' },
      { id: 'btn-m2', text: '📋 اشتراک‌های من', type: 'callback', value: 'cmd_my_services' },
    ],
    [
      { id: 'btn-m3', text: '🔄 تمدید اشتراک', type: 'callback', value: 'cmd_renew' },
      { id: 'btn-m4', text: '⚡ خرید حجم اضافه', type: 'callback', value: 'cmd_topup' },
    ],
    [
      { id: 'btn-m5', text: '🔗 تغییر لینک (Reset UUID)', type: 'callback', value: 'cmd_reset_link' },
      { id: 'btn-m6', text: '💰 کیف پول من', type: 'callback', value: 'cmd_wallet' },
    ],
  ];
}

// 1. Purchase Flow (/buy)
function handleBuyCommand(telegramId: string, now: string): ProcessMessageResult {
  const plans = dbService.getPlans();
  const buttons: InlineButton[][] = plans.map((p) => [
    {
      id: `p-${p.id}`,
      text: `📦 ${p.title} - ${p.priceTomans.toLocaleString('fa-IR')} تومان`,
      type: 'callback',
      value: `select_plan:${p.id}`,
    },
  ]);

  return {
    replyMessage: {
      id: 'bot-' + Date.now(),
      sender: 'bot',
      text: '🛒 **لیست پلن‌های اشتراک VPN پاسارگارد:**\n\nلطفاً یکی از پلن‌های زیر را جهت سفارش انتخاب نمایید:',
      buttons,
      timestamp: now,
    },
    matchedRule: 'pasarguard',
  };
}

// 2. My Services Flow (/my_services)
async function handleMyServicesCommand(telegramId: string, now: string): Promise<ProcessMessageResult> {
  const subs = dbService.getUserSubscriptions(telegramId);

  if (subs.length === 0) {
    return {
      replyMessage: {
        id: 'bot-' + Date.now(),
        sender: 'bot',
        text: '❌ شما در حال حاضر هیچ سرویس فعال یا ثبت‌شده‌ای ندارید.\nبرای خرید اشتراک جدید دکمه «خرید اشتراک جدید» را لمس کنید.',
        buttons: [
          [{ id: 'b1', text: '🛒 خرید اولین اشتراک', type: 'callback', value: 'cmd_buy' }],
        ],
        timestamp: now,
      },
      matchedRule: 'pasarguard',
    };
  }

  let text = '📋 **لیست سرویس‌های شما:**\n\n';

  for (const sub of subs) {
    const liveInfo = await pasarguardService.getUser(sub.pasarguardUsername);
    const usedGb = ((liveInfo?.used_traffic || sub.usedDataBytes) / (1024 ** 3)).toFixed(1);
    const totalGb = (sub.dataLimitBytes / (1024 ** 3)).toFixed(0);
    const expireDateStr = new Date(sub.expireTimestamp * 1000).toLocaleDateString('fa-IR');

    text += `🚀 **شناسه کاربر:** \`${sub.pasarguardUsername}\`\n` +
      `📊 **حجم مصرفی:** ${usedGb} گیگابایت از ${totalGb} گیگابایت\n` +
      `📅 **تاریخ انقضا:** ${expireDateStr}\n` +
      `🌐 **لینک اشتراک:** \`${sub.subUrl}\`\n\n` +
      `---------------------------------\n`;
  }

  return {
    replyMessage: {
      id: 'bot-' + Date.now(),
      sender: 'bot',
      text,
      buttons: getMainMenuButtons(),
      timestamp: now,
    },
    matchedRule: 'pasarguard',
  };
}

// 3. Renew Flow (/renew)
function handleRenewCommand(telegramId: string, now: string): ProcessMessageResult {
  const subs = dbService.getUserSubscriptions(telegramId);
  if (subs.length === 0) {
    return {
      replyMessage: {
        id: 'bot-' + Date.now(),
        sender: 'bot',
        text: '❌ هیچ سرویسی جهت تمدید برای شما یافت نشد.',
        timestamp: now,
      },
      matchedRule: 'pasarguard',
    };
  }

  const buttons: InlineButton[][] = subs.map((s) => [
    {
      id: `rn-${s.id}`,
      text: `🔄 تمدید سرویس ${s.pasarguardUsername}`,
      type: 'callback',
      value: `renew_sub:${s.id}`,
    },
  ]);

  return {
    replyMessage: {
      id: 'bot-' + Date.now(),
      sender: 'bot',
      text: '🔄 **تمدید اشتراک:**\nلطفاً سرویس مورد نظر جهت تمدید را انتخاب کنید:',
      buttons,
      timestamp: now,
    },
    matchedRule: 'pasarguard',
  };
}

// 4. Traffic Top-Up Flow (/topup)
function handleTopUpCommand(telegramId: string, now: string): ProcessMessageResult {
  const subs = dbService.getUserSubscriptions(telegramId);
  if (subs.length === 0) {
    return {
      replyMessage: {
        id: 'bot-' + Date.now(),
        sender: 'bot',
        text: '❌ هیچ سرویس فعالی جهت اضافه کردن ترافیک وجود ندارد.',
        timestamp: now,
      },
      matchedRule: 'pasarguard',
    };
  }

  const buttons: InlineButton[][] = subs.map((s) => [
    {
      id: `tu-${s.id}`,
      text: `⚡ افزودن ترافیک به ${s.pasarguardUsername}`,
      type: 'callback',
      value: `topup_sub:${s.id}`,
    },
  ]);

  return {
    replyMessage: {
      id: 'bot-' + Date.now(),
      sender: 'bot',
      text: '⚡ **خرید حجم اضافه (Traffic Top-Up):**\nسرویس مد نظر جهت افزایش حجم را انتخاب کنید:',
      buttons,
      timestamp: now,
    },
    matchedRule: 'pasarguard',
  };
}

// 5. Reset Link Flow (/reset_link)
function handleResetLinkCommand(telegramId: string, now: string): ProcessMessageResult {
  const subs = dbService.getUserSubscriptions(telegramId);
  if (subs.length === 0) {
    return {
      replyMessage: {
        id: 'bot-' + Date.now(),
        sender: 'bot',
        text: '❌ سرویسی برای تغییر لینک یافت نشد.',
        timestamp: now,
      },
      matchedRule: 'pasarguard',
    };
  }

  const buttons: InlineButton[][] = subs.map((s) => [
    {
      id: `rst-${s.id}`,
      text: `🔗 تغییر لینک ${s.pasarguardUsername}`,
      type: 'callback',
      value: `reset_link_sub:${s.id}`,
    },
  ]);

  return {
    replyMessage: {
      id: 'bot-' + Date.now(),
      sender: 'bot',
      text: '⚠️ **تغییر لینک و کلید اتصال (Reset Subscription URL):**\n' +
        'با تغییر لینک، شناسه قبلی شما باطل شده و لینک کاملاً جدید تولید می‌شود.',
      buttons,
      timestamp: now,
    },
    matchedRule: 'pasarguard',
  };
}

// 6. Wallet Flow (/wallet)
function handleWalletCommand(telegramId: string, now: string): ProcessMessageResult {
  const user = dbService.getOrCreateUser(telegramId, 'کاربر');
  const balance = user.walletBalance || 0;

  const buttons: InlineButton[][] = [
    [
      { id: 'w-deposit', text: '💳 شارژ کیف پول', type: 'callback', value: 'charge_wallet_start' },
      { id: 'w-history', text: '📜 تاریخچه تراکنش‌ها', type: 'callback', value: 'wallet_tx_history' },
    ],
  ];

  return {
    replyMessage: {
      id: 'bot-' + Date.now(),
      sender: 'bot',
      text: `💰 **کیف پول شما:**\n\n` +
        `🔹 موجودی فعلی: **${balance.toLocaleString('fa-IR')} تومان**\n\n` +
        `شما می‌توانید کیف پول خود را شارژ کنید تا خریدهای بعدی سریع‌تر انجام شوند.`,
      buttons,
      timestamp: now,
    },
    matchedRule: 'pasarguard',
  };
}

// Button Callback Click Processing Engine
export async function processButtonClick(
  button: InlineButton,
  config: BotConfig,
  userInfo: { telegramId?: string; firstName: string } = { firstName: 'کاربر' }
): Promise<ChatMessage> {
  const telegramId = userInfo.telegramId || 'simulated-user-123';
  const now = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
  const val = button.value;

  // Main navigation button triggers
  if (val === 'cmd_buy') return (await handleBuyCommand(telegramId, now)).replyMessage;
  if (val === 'cmd_my_services') return (await handleMyServicesCommand(telegramId, now)).replyMessage;
  if (val === 'cmd_renew') return (handleRenewCommand(telegramId, now)).replyMessage;
  if (val === 'cmd_topup') return (handleTopUpCommand(telegramId, now)).replyMessage;
  if (val === 'cmd_reset_link') return (handleResetLinkCommand(telegramId, now)).replyMessage;
  if (val === 'cmd_wallet') return (handleWalletCommand(telegramId, now)).replyMessage;

  // Plan selected -> Coupon offer
  if (val.startsWith('select_plan:')) {
    const planId = val.split(':')[1];
    const plan = dbService.getPlanById(planId);
    if (!plan) {
      return { id: 'bot-' + Date.now(), sender: 'bot', text: '❌ پلن انتخابی یافت نشد.', timestamp: now };
    }

    const buttons: InlineButton[][] = [
      [
        { id: 'cp-yes', text: '🎟️ دارم (وارد کردن کد)', type: 'callback', value: `enter_coupon:${planId}` },
        { id: 'cp-no', text: '⏭️ ندارم (ادامه پرداخت)', type: 'callback', value: `pay_buy_no_coupon:${planId}` },
      ],
    ];

    return {
      id: 'bot-' + Date.now(),
      sender: 'bot',
      text: `📦 **پلن انتخابی:** ${plan.title}\n` +
        `💰 **قیمت:** ${plan.priceTomans.toLocaleString('fa-IR')} تومان\n\n` +
        `آیا کد تخفیف دارید؟`,
      buttons,
      timestamp: now,
    };
  }

  // Enter Coupon prompt
  if (val.startsWith('enter_coupon:')) {
    const planId = val.split(':')[1];
    userSessionState[telegramId] = { step: 'awaiting_coupon', data: { planId } };
    return {
      id: 'bot-' + Date.now(),
      sender: 'bot',
      text: '🎟️ لطفاً کد تخفیف خود را ارسال کنید:',
      timestamp: now,
    };
  }

  // Pay Without Coupon Options
  if (val.startsWith('pay_buy_no_coupon:')) {
    const planId = val.split(':')[1];
    const plan = dbService.getPlanById(planId);
    if (!plan) return { id: 'bot-' + Date.now(), sender: 'bot', text: '❌ خطا در یافتن پلن', timestamp: now };

    const buttons: InlineButton[][] = [
      [
        { id: 'pay-w', text: `💳 پرداخت از کیف پول (${plan.priceTomans.toLocaleString('fa-IR')} تومان)`, type: 'callback', value: `pay_buy_wallet:${planId}:none` },
      ],
      [
        { id: 'pay-c', text: '🏦 دریافت شماره کارت جهت واریز', type: 'callback', value: `pay_buy_card:${planId}:none` },
      ],
    ];

    return {
      id: 'bot-' + Date.now(),
      sender: 'bot',
      text: `🛒 **تکمیل سفارش:** ${plan.title}\n` +
        `💰 **مبلغ قابل پرداخت:** ${plan.priceTomans.toLocaleString('fa-IR')} تومان\n\n` +
        `روش پرداخت مورد نظر را انتخاب کنید:`,
      buttons,
      timestamp: now,
    };
  }

  // Finalize Wallet Purchase Execution
  if (val.startsWith('pay_buy_wallet:')) {
    const parts = val.split(':');
    const planId = parts[1];
    const couponId = parts[2];

    const plan = dbService.getPlanById(planId);
    if (!plan) return { id: 'bot-' + Date.now(), sender: 'bot', text: '❌ پلن یافت نشد.', timestamp: now };

    let finalPrice = plan.priceTomans;
    if (couponId !== 'none') {
      const coupon = dbService.getAllCoupons().find((c) => c.id === couponId);
      if (coupon) {
        finalPrice = Math.round(finalPrice * (1 - coupon.discountPercent / 100));
        dbService.incrementCouponUsage(coupon.id);
      }
    }

    const user = dbService.getOrCreateUser(telegramId, userInfo.firstName);
    if (user.walletBalance < finalPrice) {
      return {
        id: 'bot-' + Date.now(),
        sender: 'bot',
        text: `❌ **موجودی کیف پول شما کافی نیست.**\n\n` +
          `🔹 موجودی شما: ${user.walletBalance.toLocaleString('fa-IR')} تومان\n` +
          `🔹 مبلغ فاکتور: ${finalPrice.toLocaleString('fa-IR')} تومان\n\n` +
          `لطفاً از بخش /wallet کیف پول خود را شارژ کنید.`,
        buttons: [[{ id: 'ch-w', text: '💳 شارژ کیف پول', type: 'callback', value: 'charge_wallet_start' }]],
        timestamp: now,
      };
    }

    // Deduct balance
    dbService.updateUserWallet(telegramId, -finalPrice);

    // Create Pasarguard User
    const username = `usr_${telegramId.slice(-4)}_${Math.floor(1000 + Math.random() * 9000)}`;
    const dataLimitBytes = plan.gigabytes * (1024 ** 3);
    const expireTimestampSec = Math.floor(Date.now() / 1000) + plan.durationDays * 86400;

    const pasarguardUser = await pasarguardService.createUser(username, dataLimitBytes, expireTimestampSec);

    // Save Subscription
    dbService.addSubscription({
      id: 'sub-' + Date.now(),
      userTelegramId: telegramId,
      pasarguardUsername: pasarguardUser.username,
      planId: plan.id,
      expireTimestamp: pasarguardUser.expire,
      dataLimitBytes: pasarguardUser.data_limit,
      usedDataBytes: 0,
      subUrl: pasarguardUser.sub_url,
      status: 'active',
      createdAt: new Date().toISOString(),
    });

    // Record Transaction
    dbService.addTransaction({
      userTelegramId: telegramId,
      amountTomans: finalPrice,
      type: 'purchase',
      description: `خرید اشتراک ${plan.title}`,
      status: 'completed',
    });

    return {
      id: 'bot-' + Date.now(),
      sender: 'bot',
      text: `🎉 **خرید شما با موفقیت انجام شد!**\n\n` +
        `🚀 **شناسه کاربری شما:** \`${pasarguardUser.username}\`\n` +
        `📊 **حجم:** ${plan.gigabytes} گیگابایت\n` +
        `📅 **اعتبار:** ${plan.durationDays} روز\n\n` +
        `🌐 **لینک اختصاصی اشتراک شما (VLESS / VMess / Trojan):**\n\`${pasarguardUser.sub_url}\`\n\n` +
        `لینک فوق را در نرم‌افزار V2rayNG یا Streisand کپی نمایید.`,
      timestamp: now,
    };
  }

  // Card payment request details
  if (val.startsWith('pay_buy_card:')) {
    const settings = dbService.getSettings();
    return {
      id: 'bot-' + Date.now(),
      sender: 'bot',
      text: `🏦 **اطلاعات واریز کارت به کارت:**\n\n` +
        `🔹 شماره کارت: \`${settings.cardNumber}\`\n` +
        `🔹 به نام: **${settings.cardHolder}**\n\n` +
        `پس از واریز، شماره پیگیری فیش را ارسال نمایید.`,
      timestamp: now,
    };
  }

  // Renew Subscription Action
  if (val.startsWith('renew_sub:')) {
    const subId = val.split(':')[1];
    const sub = dbService.getSubscriptionById(subId);
    if (!sub) return { id: 'bot-' + Date.now(), sender: 'bot', text: '❌ سرویس پیدا نشد.', timestamp: now };

    const plan = dbService.getPlanById(sub.planId) || dbService.getPlans()[0];
    const renewPrice = plan ? plan.priceTomans : 120000;

    const renewed = await pasarguardService.renewUser(
      sub.pasarguardUsername,
      plan ? plan.durationDays : 30,
      plan ? plan.gigabytes * (1024 ** 3) : 30 * (1024 ** 3),
      true
    );

    dbService.updateSubscription(sub.id, {
      expireTimestamp: renewed.expire,
      dataLimitBytes: renewed.data_limit,
      usedDataBytes: 0,
      status: 'active',
    });

    return {
      id: 'bot-' + Date.now(),
      sender: 'bot',
      text: `🎉 **اشتراک ${sub.pasarguardUsername} با موفقیت تمدید شد!**\n\n` +
        `📅 تاریخ انقضای جدید: ${new Date(renewed.expire * 1000).toLocaleDateString('fa-IR')}\n` +
        `📊 ترافیک مصرفی صفر شد و حجم جدید به حساب اضافه گردید.`,
      timestamp: now,
    };
  }

  // Traffic Top-Up Options
  if (val.startsWith('topup_sub:')) {
    const subId = val.split(':')[1];
    const buttons: InlineButton[][] = [
      [
        { id: 'tu-10', text: '⚡ +۱۰ گیگابایت (۴۰,۰۰۰ تومان)', type: 'callback', value: `exec_topup:${subId}:10:40000` },
        { id: 'tu-20', text: '⚡ +۲۰ گیگابایت (۷۰,۰۰۰ تومان)', type: 'callback', value: `exec_topup:${subId}:20:70000` },
      ],
      [
        { id: 'tu-50', text: '⚡ +۵۰ گیگابایت (۱۵0,۰۰۰ تومان)', type: 'callback', value: `exec_topup:${subId}:50:150000` },
      ],
    ];

    return {
      id: 'bot-' + Date.now(),
      sender: 'bot',
      text: '⚡ لطفاً میزان حجم اضافه درخواستی را انتخاب کنید:',
      buttons,
      timestamp: now,
    };
  }

  // Execute Traffic Top-Up
  if (val.startsWith('exec_topup:')) {
    const [, subId, addGbStr, priceStr] = val.split(':');
    const addGb = parseInt(addGbStr, 10);
    const price = parseInt(priceStr, 10);

    const sub = dbService.getSubscriptionById(subId);
    if (!sub) return { id: 'bot-' + Date.now(), sender: 'bot', text: '❌ سرویس یافت نشد.', timestamp: now };

    const extraBytes = addGb * (1024 ** 3);
    const updatedUser = await pasarguardService.addTraffic(sub.pasarguardUsername, extraBytes);

    dbService.updateSubscription(sub.id, {
      dataLimitBytes: updatedUser.data_limit,
    });

    return {
      id: 'bot-' + Date.now(),
      sender: 'bot',
      text: `⚡ **${addGb} گیگابایت حجم اضافه با موفقیت به سرویس ${sub.pasarguardUsername} افزوده شد!**\n` +
        `📊 ترافیک کل جدید: ${(updatedUser.data_limit / (1024 ** 3)).toFixed(0)} گیگابایت`,
      timestamp: now,
    };
  }

  // Reset Link / Revoke Sub URL
  if (val.startsWith('reset_link_sub:')) {
    const subId = val.split(':')[1];
    const sub = dbService.getSubscriptionById(subId);
    if (!sub) return { id: 'bot-' + Date.now(), sender: 'bot', text: '❌ سرویس یافت نشد.', timestamp: now };

    const newSubUrl = await pasarguardService.revokeSubUrl(sub.pasarguardUsername);
    dbService.updateSubscription(sub.id, { subUrl: newSubUrl });

    return {
      id: 'bot-' + Date.now(),
      sender: 'bot',
      text: `🔗 **لینک اشتراک جدید شما با موفقیت تولید گردید:**\n\n\`${newSubUrl}\`\n\n` +
        `⚠️ کلید قبلی شما باطل شد و اکنون فقط با این لینک جدید می‌توانید متصل شوید.`,
      timestamp: now,
    };
  }

  // Charge wallet prompt
  if (val === 'charge_wallet_start') {
    userSessionState[telegramId] = { step: 'awaiting_charge_amount', data: {} };
    return {
      id: 'bot-' + Date.now(),
      sender: 'bot',
      text: '💰 لطفاً مبلغ مورد نظر جهت شارژ کیف پول (به تومان) را وارد نمایید (مثال: 100000):',
      timestamp: now,
    };
  }

  return {
    id: 'bot-' + Date.now(),
    sender: 'bot',
    text: `دکمه «${button.text}» انتخاب شد.`,
    timestamp: now,
  };
}

async function callGeminiAi(userMessage: string, systemPrompt: string, history: ChatMessage[]): Promise<string> {
  try {
    const response = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userMessage,
        systemPrompt,
        conversationHistory: history.slice(-6),
      }),
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error || 'Server error');
    }

    const data = await response.json();
    return data.text || 'پاسخی دریافت نشد.';
  } catch (err: any) {
    throw err;
  }
}
