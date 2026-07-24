import React, { useState } from 'react';
import { Send, Users, CheckCircle2, AlertCircle, RefreshCw, MessageSquare } from 'lucide-react';
import { BotConfig, Subscriber } from '../types/bot';

interface BroadcastTabProps {
  config: BotConfig;
}

export const BroadcastTab: React.FC<BroadcastTabProps> = ({ config }) => {
  const [broadcastText, setBroadcastText] = useState('');
  const [targetChatId, setTargetChatId] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ success: boolean; message: string } | null>(null);

  // Sample active subscribers list
  const [subscribers] = useState<Subscriber[]>([
    {
      chatId: '123456789',
      firstName: 'علی رضایی',
      username: 'ali_rezaei',
      joinedAt: '۱۴۰۳/۰۵/۰۱',
      lastActive: 'چند دقیقه پیش',
      messageCount: 14,
    },
    {
      chatId: '987654321',
      firstName: 'سارا محمدی',
      username: 'sara_m',
      joinedAt: '۱۴۰۳/۰۵/۰۲',
      lastActive: 'امروز',
      messageCount: 8,
    },
  ]);

  const handleSendBroadcast = async () => {
    if (!broadcastText.trim()) return;
    if (!config.token) {
      setSendResult({
        success: false,
        message: 'برای ارسال پیام به تلگرام واقعی، ابتدا توکن ربات را در تنظیمات وارد و تایید کنید.',
      });
      return;
    }

    setIsSending(true);
    setSendResult(null);

    const chatIdToSend = targetChatId.trim() || subscribers[0].chatId;

    try {
      const res = await fetch('/api/telegram/send-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: config.token,
          chatId: chatIdToSend,
          text: broadcastText.trim(),
        }),
      });

      const data = await res.json();
      if (data.ok) {
        setSendResult({
          success: true,
          message: `پیام همگانی با موفقیت به شناسه ${chatIdToSend} ارسال شد.`,
        });
        setBroadcastText('');
      } else {
        setSendResult({
          success: false,
          message: `خطا در ارسال: ${data.error}`,
        });
      }
    } catch (err: any) {
      setSendResult({
        success: false,
        message: `خطای شبکه: ${err.message}`,
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Broadcast Composer */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Send className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">ارسال پیام همگانی (Broadcast Studio)</h2>
            <p className="text-xs text-slate-400">اطلاعیه‌ها، اخبار و پیام‌های ارتقا را به کاربران ارسال کنید</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              شناسه چت مقصد (Chat ID) - برای تست فردی یا خالی برای لیست مشترکین:
            </label>
            <input
              type="text"
              value={targetChatId}
              onChange={(e) => setTargetChatId(e.target.value)}
              placeholder="مثال: 123456789 (اگر خالی بگذارید به اولین کاربر نمونه ارسال می‌شود)"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white font-mono dir-ltr"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              متن پیام همگانی:
            </label>
            <textarea
              rows={5}
              value={broadcastText}
              onChange={(e) => setBroadcastText(e.target.value)}
              placeholder="متن اطلاعیه، پیشنهاد ویژه یا پیام عمومی برای کاربران ربات..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm text-white focus:outline-none focus:border-sky-500 leading-relaxed"
            />
          </div>

          <button
            onClick={handleSendBroadcast}
            disabled={isSending || !broadcastText.trim()}
            className="bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs sm:text-sm px-6 py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer shadow-md"
          >
            {isSending ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 rotate-180" />}
            ارسال همگانی پیام
          </button>

          {sendResult && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                sendResult.success
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
              }`}
            >
              {sendResult.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{sendResult.message}</span>
            </div>
          )}
        </div>
      </div>

      {/* Active Subscribers List */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Users className="w-4 h-4 text-sky-400" />
          لیست کاربران و مشترکین ربات
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">کاربر</th>
                <th className="py-3 px-4">Chat ID</th>
                <th className="py-3 px-4">تاریخ عضویت</th>
                <th className="py-3 px-4">تعداد پیام</th>
                <th className="py-3 px-4">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {subscribers.map((sub) => (
                <tr key={sub.chatId} className="hover:bg-slate-800/50">
                  <td className="py-3 px-4 font-medium text-white flex items-center gap-2">
                    <span>{sub.firstName}</span>
                    {sub.username && <span className="text-sky-400 text-[11px] dir-ltr">@{sub.username}</span>}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-400 dir-ltr text-right">{sub.chatId}</td>
                  <td className="py-3 px-4 text-slate-400">{sub.joinedAt}</td>
                  <td className="py-3 px-4 font-mono text-emerald-400">{sub.messageCount}</td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => setTargetChatId(sub.chatId.toString())}
                      className="text-sky-400 hover:underline text-[11px] cursor-pointer"
                    >
                      انتخاب برای ارسال
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
