import fs from 'fs';
import path from 'path';

export interface UserRecord {
  telegramId: string;
  firstName: string;
  username?: string;
  phone?: string;
  isVerified: boolean;
  walletBalance: number; // in Tomans
  createdAt: string;
}

export interface ServicePlan {
  id: string;
  title: string;
  gigabytes: number;
  durationDays: number;
  priceTomans: number;
  isActive: boolean;
}

export interface SubscriptionRecord {
  id: string;
  userTelegramId: string;
  pasarguardUsername: string;
  planId: string;
  expireTimestamp: number; // unix timestamp in seconds
  dataLimitBytes: number; // in bytes
  usedDataBytes: number; // in bytes
  subUrl: string;
  status: 'active' | 'expired' | 'disabled' | 'limited';
  createdAt: string;
}

export interface CouponRecord {
  id: string;
  code: string;
  discountPercent: number; // 1-100
  maxUses: number;
  currentUses: number;
  isActive: boolean;
  expiresAt?: string;
}

export interface TransactionRecord {
  id: string;
  userTelegramId: string;
  amountTomans: number;
  type: 'deposit' | 'purchase' | 'renewal' | 'topup' | 'refund';
  description: string;
  status: 'pending' | 'completed' | 'failed' | 'rejected';
  receiptImage?: string;
  trackingCode?: string;
  createdAt: string;
}

export interface SmsVerification {
  phone: string;
  telegramId: string;
  code: string;
  expiresAt: number; // timestamp ms
  verified: boolean;
}

export interface SystemSettings {
  pasarguardHost: string;
  pasarguardUsername: string;
  pasarguardPassword: string;
  cardNumber: string;
  cardHolder: string;
  smsApiKey: string;
  minWalletCharge: number;
  isSmsRequired: boolean;
}

const DB_FILE_PATH = path.join(process.cwd(), 'pasarguard_db.json');

interface DatabaseSchema {
  users: Record<string, UserRecord>;
  plans: ServicePlan[];
  subscriptions: SubscriptionRecord[];
  coupons: CouponRecord[];
  transactions: TransactionRecord[];
  smsCodes: Record<string, SmsVerification>;
  settings: SystemSettings;
}

const DEFAULT_PLANS: ServicePlan[] = [
  { id: 'plan-1', title: 'پلن برنزی (۳۰ گیگ - ۱ ماه)', gigabytes: 30, durationDays: 30, priceTomans: 120000, isActive: true },
  { id: 'plan-2', title: 'پلن نقره‌ای (۵۰ گیگ - ۱ ماه)', gigabytes: 50, durationDays: 30, priceTomans: 180000, isActive: true },
  { id: 'plan-3', title: 'پلن طلایی (۱۰۰ گیگ - ۲ ماه)', gigabytes: 100, durationDays: 60, priceTomans: 320000, isActive: true },
  { id: 'plan-4', title: 'پلن الماس (۲۰۰ گیگ - ۳ ماه)', gigabytes: 200, durationDays: 90, priceTomans: 580000, isActive: true },
];

const DEFAULT_COUPONS: CouponRecord[] = [
  { id: 'c-1', code: 'MIRZA20', discountPercent: 20, maxUses: 100, currentUses: 5, isActive: true },
  { id: 'c-2', code: 'NEWYEAR', discountPercent: 15, maxUses: 50, currentUses: 2, isActive: true },
];

const DEFAULT_SETTINGS: SystemSettings = {
  pasarguardHost: process.env.PASARGUARD_HOST || 'https://panel.example.com',
  pasarguardUsername: process.env.PASARGUARD_USERNAME || 'admin',
  pasarguardPassword: process.env.PASARGUARD_PASSWORD || 'admin',
  cardNumber: '6037-9918-1234-5678',
  cardHolder: 'میرزا بهامیر - پاسارگارد',
  smsApiKey: process.env.SMS_API_KEY || '',
  minWalletCharge: 50000,
  isSmsRequired: false,
};

class DbService {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.loadDb();
  }

  private loadDb(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE_PATH)) {
        const raw = fs.readFileSync(DB_FILE_PATH, 'utf-8');
        const parsed = JSON.parse(raw);
        return {
          users: parsed.users || {},
          plans: parsed.plans || DEFAULT_PLANS,
          subscriptions: parsed.subscriptions || [],
          coupons: parsed.coupons || DEFAULT_COUPONS,
          transactions: parsed.transactions || [],
          smsCodes: parsed.smsCodes || {},
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
        };
      }
    } catch (err) {
      console.error('Error loading database file, using default structure:', err);
    }

    return {
      users: {},
      plans: DEFAULT_PLANS,
      subscriptions: [],
      coupons: DEFAULT_COUPONS,
      transactions: [],
      smsCodes: {},
      settings: DEFAULT_SETTINGS,
    };
  }

  public saveDb(): void {
    try {
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Error saving database file:', err);
    }
  }

  // --- Settings ---
  public getSettings(): SystemSettings {
    return this.data.settings;
  }

  public updateSettings(updated: Partial<SystemSettings>): SystemSettings {
    this.data.settings = { ...this.data.settings, ...updated };
    this.saveDb();
    return this.data.settings;
  }

  // --- Users ---
  public getUser(telegramId: string): UserRecord | null {
    return this.data.users[telegramId] || null;
  }

  public getOrCreateUser(telegramId: string, firstName: string, username?: string): UserRecord {
    if (!this.data.users[telegramId]) {
      this.data.users[telegramId] = {
        telegramId,
        firstName,
        username,
        isVerified: !this.data.settings.isSmsRequired,
        walletBalance: 0,
        createdAt: new Date().toISOString(),
      };
      this.saveDb();
    } else {
      // Update info
      this.data.users[telegramId].firstName = firstName;
      if (username) this.data.users[telegramId].username = username;
      this.saveDb();
    }
    return this.data.users[telegramId];
  }

  public updateUserWallet(telegramId: string, deltaAmount: number): number {
    const user = this.data.users[telegramId];
    if (!user) throw new Error('کاربر یافت نشد');
    user.walletBalance += deltaAmount;
    this.saveDb();
    return user.walletBalance;
  }

  public setUserPhoneVerified(telegramId: string, phone: string): void {
    const user = this.data.users[telegramId];
    if (user) {
      user.phone = phone;
      user.isVerified = true;
      this.saveDb();
    }
  }

  public getAllUsers(): UserRecord[] {
    return Object.values(this.data.users);
  }

  // --- Plans ---
  public getPlans(): ServicePlan[] {
    return this.data.plans.filter((p) => p.isActive);
  }

  public getAllPlans(): ServicePlan[] {
    return this.data.plans;
  }

  public getPlanById(planId: string): ServicePlan | null {
    return this.data.plans.find((p) => p.id === planId) || null;
  }

  public savePlan(plan: ServicePlan): ServicePlan {
    const idx = this.data.plans.findIndex((p) => p.id === plan.id);
    if (idx >= 0) {
      this.data.plans[idx] = plan;
    } else {
      this.data.plans.push(plan);
    }
    this.saveDb();
    return plan;
  }

  public deletePlan(planId: string): void {
    this.data.plans = this.data.plans.filter((p) => p.id !== planId);
    this.saveDb();
  }

  // --- Subscriptions ---
  public getUserSubscriptions(telegramId: string): SubscriptionRecord[] {
    return this.data.subscriptions.filter((s) => s.userTelegramId === telegramId);
  }

  public getSubscriptionById(subId: string): SubscriptionRecord | null {
    return this.data.subscriptions.find((s) => s.id === subId) || null;
  }

  public getAllSubscriptions(): SubscriptionRecord[] {
    return this.data.subscriptions;
  }

  public addSubscription(sub: SubscriptionRecord): SubscriptionRecord {
    this.data.subscriptions.push(sub);
    this.saveDb();
    return sub;
  }

  public updateSubscription(subId: string, updated: Partial<SubscriptionRecord>): SubscriptionRecord | null {
    const idx = this.data.subscriptions.findIndex((s) => s.id === subId);
    if (idx >= 0) {
      this.data.subscriptions[idx] = { ...this.data.subscriptions[idx], ...updated };
      this.saveDb();
      return this.data.subscriptions[idx];
    }
    return null;
  }

  // --- Coupons ---
  public getCouponByCode(code: string): CouponRecord | null {
    const cleanCode = code.trim().toUpperCase();
    return this.data.coupons.find((c) => c.code.toUpperCase() === cleanCode && c.isActive) || null;
  }

  public getAllCoupons(): CouponRecord[] {
    return this.data.coupons;
  }

  public saveCoupon(coupon: CouponRecord): CouponRecord {
    const idx = this.data.coupons.findIndex((c) => c.id === coupon.id);
    if (idx >= 0) {
      this.data.coupons[idx] = coupon;
    } else {
      this.data.coupons.push(coupon);
    }
    this.saveDb();
    return coupon;
  }

  public incrementCouponUsage(couponId: string): void {
    const coupon = this.data.coupons.find((c) => c.id === couponId);
    if (coupon) {
      coupon.currentUses += 1;
      this.saveDb();
    }
  }

  // --- Transactions ---
  public addTransaction(tx: Omit<TransactionRecord, 'id' | 'createdAt'>): TransactionRecord {
    const newTx: TransactionRecord = {
      ...tx,
      id: 'tx-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      createdAt: new Date().toISOString(),
    };
    this.data.transactions.unshift(newTx);
    this.saveDb();
    return newTx;
  }

  public getUserTransactions(telegramId: string): TransactionRecord[] {
    return this.data.transactions.filter((t) => t.userTelegramId === telegramId);
  }

  public getAllTransactions(): TransactionRecord[] {
    return this.data.transactions;
  }

  public approveTransaction(txId: string): TransactionRecord | null {
    const tx = this.data.transactions.find((t) => t.id === txId);
    if (tx && tx.status === 'pending') {
      tx.status = 'completed';
      this.updateUserWallet(tx.userTelegramId, tx.amountTomans);
      this.saveDb();
      return tx;
    }
    return null;
  }

  public rejectTransaction(txId: string): TransactionRecord | null {
    const tx = this.data.transactions.find((t) => t.id === txId);
    if (tx && tx.status === 'pending') {
      tx.status = 'rejected';
      this.saveDb();
      return tx;
    }
    return null;
  }

  // --- SMS OTP ---
  public setSmsCode(phone: string, telegramId: string, code: string, ttlSeconds = 300): void {
    this.data.smsCodes[telegramId] = {
      phone,
      telegramId,
      code,
      expiresAt: Date.now() + ttlSeconds * 1000,
      verified: false,
    };
    this.saveDb();
  }

  public verifySmsCode(telegramId: string, code: string): boolean {
    const record = this.data.smsCodes[telegramId];
    if (!record) return false;
    if (Date.now() > record.expiresAt) return false;
    if (record.code === code) {
      record.verified = true;
      this.setUserPhoneVerified(telegramId, record.phone);
      this.saveDb();
      return true;
    }
    return false;
  }
}

export const dbService = new DbService();
