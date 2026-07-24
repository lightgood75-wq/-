import React, { useState } from 'react';
import { Radio, Link as LinkIcon, RefreshCw, CheckCircle2, AlertCircle, Server, Globe, ShieldCheck } from 'lucide-react';
import { BotConfig, TelegramMe, WebhookInfo } from '../types/bot';

interface WebhookTabProps {
  config: BotConfig;
  onUpdateConfig: (updated: Partial<BotConfig>) => void;
  telegramMe: TelegramMe | null;
  setTelegramMe: (me: TelegramMe | null) => void;
}

export const WebhookTab: React.FC<WebhookTabProps> = ({
  config,
  onUpdateConfig,
  telegramMe,
  setTelegramMe,
}) => {
  const [tokenInput, setTokenInput] = useState(config.token || '');
  const [isLoading, setIsLoading] = useState(false);
  const [webhookInfo, setWebhookInfo] = useState<WebhookInfo | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const appUrl = window.location.origin;
  const webhookEndpoint = `${appUrl}/api/telegram/webhook`;

  const handleFetchWebhookInfo = async () => {
    if (!tokenInput.trim()) return;
    setIsLoading(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/telegram/get-webhook-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tokenInput.trim() }),
      });
      const data = await res.json();
      if (data.ok) {
        setWebhookInfo(data.result);
        setStatusMessage({ type: 'success', text: 'اطلاعات وب‌هوک با موفقیت دریافت شد.' });
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'خطا در دریافت وضعیت وب‌هوک' });
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSetWebhook = async () => {
    if (!tokenInput.trim()) return;
    setIsLoading(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/telegram/set-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: tokenInput.trim(),
          webhookUrl: appUrl,
        }),
      });

      const data = await res.json();
      if (data.ok) {
        onUpdateConfig({ token: tokenInput.trim(), webhookUrl: data.targetUrl });
        setStatusMessage({ type: 'success', text: `وب‌هوک تلگرام با موفقیت ست شد: ${data.targetUrl}` });
        handleFetchWebhookInfo();
      } else {
        setStatusMessage({ type: 'error', text: data.error });
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Overview Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">تنظیمات و وضعیت Webhook تلگرام</h2>
            <p className="text-xs text-slate-400">
              ارتباط دوطرفه زنده بین سرورهای تلگرام و این اپلیکیشن
            </p>
          </div>
        </div>

        {/* Current Endpoint Box */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
          <span className="text-xs text-slate-400 font-medium block">آدرس نهایی وب‌هوک شما (Webhook URL):</span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={webhookEndpoint}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-sky-400 font-mono dir-ltr select-all"
            />
            <button
              onClick={() => navigator.clipboard.writeText(webhookEndpoint)}
              className="bg-slate-800 hover:bg-slate-700 text-white text-xs px-3 py-2 rounded-lg font-medium transition-colors cursor-pointer shrink-0"
            >
              کپی
            </button>
          </div>
        </div>

        {/* Form Inputs */}
        <div className="space-y-3">
          <label className="block text-xs font-medium text-slate-300">
            توکن ربات جهت اتصال زنده:
          </label>
          <div className="flex gap-2">
            <input
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ"
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white font-mono dir-ltr"
            />
            <button
              onClick={handleSetWebhook}
              disabled={isLoading}
              className="bg-sky-500 hover:bg-sky-400 text-white text-xs font-medium px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer shrink-0 disabled:opacity-50"
            >
              {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <LinkIcon className="w-4 h-4" />}
              تنظیم Webhook روی تلگرام
            </button>
            <button
              onClick={handleFetchWebhookInfo}
              disabled={isLoading}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs px-3 py-2.5 rounded-xl transition-colors cursor-pointer shrink-0"
            >
              بررسی وضعیت
            </button>
          </div>
        </div>

        {/* Feedback Alert */}
        {statusMessage && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}
      </div>

      {/* Webhook Status Details Card */}
      {webhookInfo && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Server className="w-4 h-4 text-sky-400" />
            گزارش زنده سرور تلگرام (getWebhookInfo)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl space-y-1">
              <span className="text-slate-500 block">آدرس فعال Webhook:</span>
              <span className="font-mono text-sky-400 dir-ltr block truncate">{webhookInfo.url || 'تنظیم نشده'}</span>
            </div>

            <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl space-y-1">
              <span className="text-slate-500 block">آپدیت‌های در صف انتظار:</span>
              <span className="font-mono text-emerald-400 text-base font-bold">{webhookInfo.pending_update_count}</span>
            </div>

            {webhookInfo.last_error_message && (
              <div className="bg-rose-500/10 border border-rose-500/30 p-3 rounded-xl sm:col-span-2 space-y-1 text-rose-300">
                <span className="font-bold block">آخرین خطای گزارش‌شده از تلگرام:</span>
                <span className="font-mono text-xs dir-ltr block">{webhookInfo.last_error_message}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
