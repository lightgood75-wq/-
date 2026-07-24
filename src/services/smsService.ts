import { dbService } from './dbService';

export class SmsService {
  // Send SMS verification OTP code
  public async sendOtp(phone: string, telegramId: string): Promise<{ ok: boolean; code?: string; message: string }> {
    // Standardize phone number format (09123456789)
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      return { ok: false, message: 'شماره موبایل وارد شده معتبر نیست. مثال: 09123456789' };
    }

    // Generate random 5-digit code
    const code = Math.floor(10000 + Math.random() * 90000).toString();
    dbService.setSmsCode(cleanPhone, telegramId, code, 300); // 5 mins TTL

    const settings = dbService.getSettings();

    // If SMS API key configured, send via SMS Panel
    if (settings.smsApiKey) {
      try {
        // Sample IPPanel / Kavenegar request call
        const response = await fetch('https://rest.ippanel.com/v1/messages/patterns/send', {
          method: 'POST',
          headers: {
            Authorization: settings.smsApiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            pattern_code: 'otp-verification',
            originator: '+983000505',
            recipient: cleanPhone,
            values: { code },
          }),
        });

        if (response.ok) {
          return { ok: true, message: `کد تایید ۵ رقمی به شماره ${cleanPhone} پیامک شد.` };
        }
      } catch (err: any) {
        console.warn('SMS API call error, falling back to simulated SMS code:', err.message);
      }
    }

    // Fallback mode for development/testing
    return {
      ok: true,
      code,
      message: `کد تایید پیامکی جهت تست: ${code} (در صورت تنظیم کلید SMS API پیامک واقعی ارسال می‌گردد)`,
    };
  }

  // Verify OTP code
  public verifyOtp(telegramId: string, code: string): { ok: boolean; message: string } {
    const isSuccess = dbService.verifySmsCode(telegramId, code.trim());
    if (isSuccess) {
      return { ok: true, message: 'شماره موبایل شما با موفقیت تایید و فعال گردید.' };
    }
    return { ok: false, message: 'کد تایید وارد شده اشتباه است یا منقضی شده است.' };
  }
}

export const smsService = new SmsService();
