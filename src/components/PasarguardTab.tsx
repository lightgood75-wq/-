import React, { useState, useEffect } from 'react';
import { Server, ShieldCheck, Tag, CreditCard, Users, RefreshCw, Plus, Trash2, CheckCircle2, AlertCircle, Key, DollarSign } from 'lucide-react';

interface SystemSettings {
  pasarguardHost: string;
  pasarguardUsername: string;
  pasarguardPassword: string;
  cardNumber: string;
  cardHolder: string;
  smsApiKey: string;
  minWalletCharge: number;
  isSmsRequired: boolean;
}

interface ServicePlan {
  id: string;
  title: string;
  gigabytes: number;
  durationDays: number;
  priceTomans: number;
  isActive: boolean;
}

interface CouponRecord {
  id: string;
  code: string;
  discountPercent: number;
  maxUses: number;
  currentUses: number;
  isActive: boolean;
}

interface TransactionRecord {
  id: string;
  userTelegramId: string;
  amountTomans: number;
  type: string;
  description: string;
  status: 'pending' | 'completed' | 'failed' | 'rejected';
  createdAt: string;
}

export const PasarguardTab: React.FC = () => {
  const [subTab, setSubTab] = useState<'settings' | 'plans' | 'coupons' | 'transactions'>('settings');
  const [settings, setSettings] = useState<SystemSettings>({
    pasarguardHost: '',
    pasarguardUsername: '',
    pasarguardPassword: '',
    cardNumber: '',
    cardHolder: '',
    smsApiKey: '',
    minWalletCharge: 50000,
    isSmsRequired: false,
  });

  const [plans, setPlans] = useState<ServicePlan[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // New Plan Form State
  const [newPlan, setNewPlan] = useState({
    title: '',
    gigabytes: 30,
    durationDays: 30,
    priceTomans: 120000,
  });

  // New Coupon Form State
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discountPercent: 20,
    maxUses: 100,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [resSet, resPlan, resCpn, resTx] = await Promise.all([
        fetch('/api/pasarguard/settings').then((r) => r.json()),
        fetch('/api/pasarguard/plans').then((r) => r.json()),
        fetch('/api/pasarguard/coupons').then((r) => r.json()),
        fetch('/api/pasarguard/transactions').then((r) => r.json()),
      ]);

      if (resSet.ok) setSettings(resSet.settings);
      if (resPlan.ok) setPlans(resPlan.plans);
      if (resCpn.ok) setCoupons(resCpn.coupons);
      if (resTx.ok) setTransactions(resTx.transactions);
    } catch (err) {
      console.error('Error fetching Pasarguard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    setIsLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/pasarguard/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (data.ok) {
        setStatusMsg({ type: 'success', text: 'تنظیمات پانل پاسارگارد با موفقیت ذخیره شد.' });
      } else {
        setStatusMsg({ type: 'error', text: data.error || 'خطا در ذخیره تنظیمات' });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestConnection = async () => {
    setIsLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/pasarguard/test-connection', { method: 'POST' });
      const data = await res.json();
      if (data.ok) {
        setStatusMsg({ type: 'success', text: data.message });
      } else {
        setStatusMsg({ type: 'error', text: data.error });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddPlan = async () => {
    if (!newPlan.title.trim()) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/pasarguard/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: 'plan-' + Date.now(),
          ...newPlan,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setPlans((prev) => [...prev, data.plan]);
        setNewPlan({ title: '', gigabytes: 30, durationDays: 30, priceTomans: 120000 });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeletePlan = async (id: string) => {
    try {
      await fetch(`/api/pasarguard/plans/${id}`, { method: 'DELETE' });
      setPlans((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddCoupon = async () => {
    if (!newCoupon.code.trim()) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/pasarguard/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: 'cpn-' + Date.now(),
          code: newCoupon.code.trim().toUpperCase(),
          discountPercent: newCoupon.discountPercent,
          maxUses: newCoupon.maxUses,
          currentUses: 0,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setCoupons((prev) => [...prev, data.coupon]);
        setNewCoupon({ code: '', discountPercent: 20, maxUses: 100 });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApproveTx = async (id: string) => {
    try {
      const res = await fetch('/api/pasarguard/transactions/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (data.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRejectTx = async (id: string) => {
    try {
      const res = await fetch('/api/pasarguard/transactions/reject', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (data.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Server className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">مدیریت پنل پاسارگارد (Pasarguard Edition)</h2>
            <p className="text-xs text-slate-400">تنظیمات سرور، پلن‌های فروش، کدهای تخفیف و تایید واریزی‌های کاربران</p>
          </div>
        </div>

        {/* Sub Navigation Tabs */}
        <div className="flex bg-slate-950 p-1.5 rounded-xl border border-slate-800 text-xs">
          <button
            onClick={() => setSubTab('settings')}
            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              subTab === 'settings' ? 'bg-sky-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            اتصال و تنظیمات
          </button>
          <button
            onClick={() => setSubTab('plans')}
            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              subTab === 'plans' ? 'bg-sky-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            پلن‌های فروش
          </button>
          <button
            onClick={() => setSubTab('coupons')}
            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              subTab === 'coupons' ? 'bg-sky-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            کدهای تخفیف
          </button>
          <button
            onClick={() => setSubTab('transactions')}
            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              subTab === 'transactions' ? 'bg-sky-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            تراکنش‌ها ({transactions.filter((t) => t.status === 'pending').length})
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center gap-2 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
              : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* 1. Settings SubTab */}
      {subTab === 'settings' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Key className="w-4 h-4 text-sky-400" />
            تنظیمات اتصال به سرور پاسارگارد / Marzban
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">آدرس سرور پاسارگارد (URL):</label>
              <input
                type="text"
                value={settings.pasarguardHost}
                onChange={(e) => setSettings({ ...settings, pasarguardHost: e.target.value })}
                placeholder="https://panel.example.com"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-sky-400 font-mono dir-ltr"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">نام کاربری ادمین پاسارگارد:</label>
              <input
                type="text"
                value={settings.pasarguardUsername}
                onChange={(e) => setSettings({ ...settings, pasarguardUsername: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white font-mono dir-ltr"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">رمز عبور ادمین پاسارگارد:</label>
              <input
                type="password"
                value={settings.pasarguardPassword}
                onChange={(e) => setSettings({ ...settings, pasarguardPassword: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white font-mono dir-ltr"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">شماره کارت جهت واریز دستی:</label>
              <input
                type="text"
                value={settings.cardNumber}
                onChange={(e) => setSettings({ ...settings, cardNumber: e.target.value })}
                placeholder="6037-9918-XXXX-XXXX"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white font-mono dir-ltr"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">نام دارنده کارت:</label>
              <input
                type="text"
                value={settings.cardHolder}
                onChange={(e) => setSettings({ ...settings, cardHolder: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">کلید SMS API (IPPanel/Kavenegar):</label>
              <input
                type="password"
                value={settings.smsApiKey}
                onChange={(e) => setSettings({ ...settings, smsApiKey: e.target.value })}
                placeholder="اختیاری - جهت ارسال پیامک کد تایید"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white font-mono dir-ltr"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-4 border-t border-slate-800">
            <button
              onClick={handleSaveSettings}
              disabled={isLoading}
              className="bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold px-6 py-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-2"
            >
              {isLoading && <RefreshCw className="w-4 h-4 animate-spin" />}
              ذخیره تنظیمات
            </button>

            <button
              onClick={handleTestConnection}
              disabled={isLoading}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
            >
              بررسی و تست اتصال به پاسارگارد
            </button>
          </div>
        </div>
      )}

      {/* 2. Plans SubTab */}
      {subTab === 'plans' && (
        <div className="space-y-6">
          {/* Create Plan Form */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-sky-400" />
              افزودن پلن فروش جدید
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                placeholder="عنوان پلن (مثال: پلن ۵۰ گیگ)"
                value={newPlan.title}
                onChange={(e) => setNewPlan({ ...newPlan, title: e.target.value })}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
              <input
                type="number"
                placeholder="حجم (گیگابایت)"
                value={newPlan.gigabytes}
                onChange={(e) => setNewPlan({ ...newPlan, gigabytes: parseInt(e.target.value, 10) || 0 })}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
              <input
                type="number"
                placeholder="مدت اعتبار (روز)"
                value={newPlan.durationDays}
                onChange={(e) => setNewPlan({ ...newPlan, durationDays: parseInt(e.target.value, 10) || 0 })}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
              <input
                type="number"
                placeholder="قیمت (تومان)"
                value={newPlan.priceTomans}
                onChange={(e) => setNewPlan({ ...newPlan, priceTomans: parseInt(e.target.value, 10) || 0 })}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <button
              onClick={handleAddPlan}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all cursor-pointer"
            >
              + ثبت پلن جدید
            </button>
          </div>

          {/* Plans Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-white mb-4">لیست پلن‌های تعریف شده:</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">عنوان</th>
                    <th className="py-3 px-4">حجم</th>
                    <th className="py-3 px-4">مدت</th>
                    <th className="py-3 px-4">قیمت</th>
                    <th className="py-3 px-4">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {plans.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-4 font-bold text-white">{p.title}</td>
                      <td className="py-3 px-4 font-mono text-sky-400">{p.gigabytes} GB</td>
                      <td className="py-3 px-4">{p.durationDays} روز</td>
                      <td className="py-3 px-4 font-mono text-emerald-400">{p.priceTomans.toLocaleString('fa-IR')} تومان</td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => handleDeletePlan(p.id)}
                          className="text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. Coupons SubTab */}
      {subTab === 'coupons' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Tag className="w-4 h-4 text-sky-400" />
              ایجاد کد تخفیف جدید
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="کد تخفیف (مثال: OFF20)"
                value={newCoupon.code}
                onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white uppercase font-mono dir-ltr"
              />
              <input
                type="number"
                placeholder="درصد تخفیف (۱ تا ۱۰۰)"
                value={newCoupon.discountPercent}
                onChange={(e) => setNewCoupon({ ...newCoupon, discountPercent: parseInt(e.target.value, 10) || 0 })}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
              <input
                type="number"
                placeholder="حداکثر تعداد استفاده"
                value={newCoupon.maxUses}
                onChange={(e) => setNewCoupon({ ...newCoupon, maxUses: parseInt(e.target.value, 10) || 0 })}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <button
              onClick={handleAddCoupon}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all cursor-pointer"
            >
              + افزودن کد تخفیف
            </button>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-white mb-4">لیست کدهای تخفیف فعال:</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">کد تخفیف</th>
                    <th className="py-3 px-4">درصد</th>
                    <th className="py-3 px-4">تعداد استفاده</th>
                    <th className="py-3 px-4">وضعیت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {coupons.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 px-4 font-mono font-bold text-sky-400 dir-ltr text-right">{c.code}</td>
                      <td className="py-3 px-4 font-mono text-emerald-400">{c.discountPercent}%</td>
                      <td className="py-3 px-4">{c.currentUses} / {c.maxUses}</td>
                      <td className="py-3 px-4">
                        <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded text-[10px]">
                          فعال
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. Transactions SubTab */}
      {subTab === 'transactions' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-sky-400" />
            درخواست‌های واریز و شارژ کیف پول
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">کاربر (Telegram ID)</th>
                  <th className="py-3 px-4">مبلغ</th>
                  <th className="py-3 px-4">شرح</th>
                  <th className="py-3 px-4">تاریخ</th>
                  <th className="py-3 px-4">وضعیت</th>
                  <th className="py-3 px-4">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-6 text-slate-500">
                      هیچ تراکنشی یافت نشد.
                    </td>
                  </tr>
                ) : (
                  transactions.map((t) => (
                    <tr key={t.id}>
                      <td className="py-3 px-4 font-mono text-sky-400">{t.userTelegramId}</td>
                      <td className="py-3 px-4 font-bold text-emerald-400">{t.amountTomans.toLocaleString('fa-IR')} تومان</td>
                      <td className="py-3 px-4">{t.description}</td>
                      <td className="py-3 px-4 text-slate-400">{new Date(t.createdAt).toLocaleDateString('fa-IR')}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            t.status === 'completed'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                              : t.status === 'pending'
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                              : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                          }`}
                        >
                          {t.status === 'completed' ? 'تایید شده' : t.status === 'pending' ? 'در انتظار تایید' : 'رد شده'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {t.status === 'pending' && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleApproveTx(t.id)}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white px-2 py-1 rounded text-[11px] cursor-pointer font-bold"
                            >
                              تایید و شارژ
                            </button>
                            <button
                              onClick={() => handleRejectTx(t.id)}
                              className="bg-rose-600 hover:bg-rose-500 text-white px-2 py-1 rounded text-[11px] cursor-pointer"
                            >
                              رد
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
