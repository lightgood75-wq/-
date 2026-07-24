import React, { useState } from 'react';
import { X, Key, CheckCircle2, AlertCircle, Link as LinkIcon, RefreshCw, ExternalLink, ShieldCheck } from 'lucide-react';
import { BotConfig, TelegramMe, WebhookInfo } from '../types/bot';

interface TokenModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: BotConfig;
  onSaveConfig: (updated: Partial<BotConfig>) => void;
  telegramMe: TelegramMe | null;
  setTelegramMe: (me: TelegramMe | null) => void;
}

export const TokenModal: React.FC<TokenModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  telegramMe,
  setTelegramMe,
}) => {
  const [inputToken, setInputToken] = useState(config.token || '');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [webhookSetting, setWebhookSetting] = useState(false);
  const [webhookInfo, setWebhookInfo] = useState<WebhookInfo | null>(null);

  if (!isOpen) return null;

  const currentAppUrl = window.location.origin;

  const handleTestToken = async () => {
    if (!inputToken.trim()) {
      setTestResult({ success: false, message: 'لطفاً توکن ربات را وارد کنید.' });
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const res = await fetch('/api/telegram/test-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: inputToken.trim() }),
      });

      const data = await res.json();
      if (data.ok) {
        setTelegramMe(data.result);
        onSaveConfig({
          token: inputToken.trim(),
          name: data.result.first_name,
          username: data.result.username,
        });
        setTestResult({
          success: true,
          message: `ارتباط برقرار شد! ربات @${data.result.username} فعال است.`,
        });

        // Automatically fetch webhook info
        fetchWebhookInfo(inputToken.trim());
      } else {
        setTestResult({
          success: false,
          message: data.error || 'توکن معتبر نیست.',
        });
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        message: 'خطا در ارتباط با سرور: ' + err.message,
      });
    } finally {
      setTesting(false);
    }
  };

  const fetchWebhookInfo = async (tokenStr: string) => {
    try {
      const res = await fetch('/api/telegram/get-webhook-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tokenStr }),
      });
      const data = await res.json();
      if (data.ok) {
        setWebhookInfo(data.result);
      }
    } catch (err) {
      console.error('Failed to get webhook info:', err);
    }
  };

  const handleSetWebhook = async () => {
    if (!inputToken.trim()) return;
    setWebhookSetting(true);

    try {
      const res = await fetch('/api/telegram/set-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: inputToken.trim(),
          webhookUrl: currentAppUrl,
        }),
      });

      const data = await res.json();
      if (data.ok) {
        onSaveConfig({ webhookUrl: data.targetUrl });
        setTestResult({
          success: true,
          message: `وب‌هوک با موفقیت ست شد: ${data.targetUrl}`,
        });
        fetchWebhookInfo(inputToken.trim());
      } else {
        setTestResult({
          success: false,
          message: 'خطا در تنظیم وب‌هوک: ' + data.error,
        });
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        message: 'خطا در شبکه: ' + err.message,
      });
    } finally {
      setWebhookSetting(false);
    }
  };

  const handleDisconnect = () => {
    setInputToken('');
    setTelegramMe(null);
    setWebhookInfo(null);
    onSaveConfig({ token: '', webhookUrl: '' });
    setTestResult({ success: true, message: 'توکن با موفقیت حذف شد. به حالت شبیه‌ساز برگشتید.' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn" dir="rtl">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 left-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">تنظیم توکن تلگرام (@BotFather)</h3>
            <p className="text-xs text-slate-400">اتصال ربات به تلگرام واقعی جهت پاسخگویی به کاربران واقعی</p>
          </div>
        </div>

        {/* Input Form */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              توکن ربات تلگرام (Bot API Token)
            </label>
            <div className="relative">
              <input
                type="password"
                value={inputToken}
                onChange={(e) => setInputToken(e.target.value)}
                placeholder="مثال: 123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500 font-mono tracking-wide dir-ltr text-left"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
              <span>توکن را می‌توانید از ربات</span>
              <a
                href="https://t.me/BotFather"
                target="_blank"
                rel="noreferrer"
                className="text-sky-400 hover:underline inline-flex items-center gap-0.5"
              >
                @BotFather
                <ExternalLink className="w-3 h-3" />
              </a>
              <span>در تلگرام دریافت کنید.</span>
            </p>
          </div>

          {/* Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              onClick={handleTestToken}
              disabled={testing}
              className="flex-1 bg-sky-500 hover:bg-sky-400 text-white font-medium text-xs sm:text-sm px-4 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {testing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              تست و ذخیره توکن
            </button>

            {telegramMe && (
              <button
                onClick={handleSetWebhook}
                disabled={webhookSetting}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs sm:text-sm px-4 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {webhookSetting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <LinkIcon className="w-4 h-4" />}
                اتصال وب‌هوک خودکار
              </button>
            )}

            {config.token && (
              <button
                onClick={handleDisconnect}
                className="bg-rose-500/10 text-rose-400 border border-rose-500/30 hover:bg-rose-500/20 text-xs px-3 py-2.5 rounded-xl transition-all cursor-pointer"
              >
                قطع اتصال
              </button>
            )}
          </div>

          {/* Test Status Feedback */}
          {testResult && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                testResult.success
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
              }`}
            >
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-medium">{testResult.message}</p>
              </div>
            </div>
          )}

          {/* Bot Details if Connected */}
          {telegramMe && (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2 text-xs">
              <div className="flex justify-between items-center text-slate-300">
                <span className="text-slate-500">نام ربات:</span>
                <span className="font-semibold">{telegramMe.first_name}</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span className="text-slate-500">آیدی کاربری:</span>
                <span className="font-mono dir-ltr text-sky-400">@{telegramMe.username}</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span className="text-slate-500">شناسه (ID):</span>
                <span className="font-mono dir-ltr">{telegramMe.id}</span>
              </div>
              {webhookInfo && (
                <div className="pt-2 border-t border-slate-800 text-slate-400">
                  <div className="flex justify-between items-center">
                    <span>آدرس Webhook:</span>
                    <span className="font-mono text-[10px] text-slate-300 dir-ltr truncate max-w-[200px]">
                      {webhookInfo.url || 'تنظیم نشده'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <span>آپدیت‌های معلق (Pending):</span>
                    <span className="font-mono text-emerald-400">{webhookInfo.pending_update_count}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
