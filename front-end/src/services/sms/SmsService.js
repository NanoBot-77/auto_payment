import { ConsoleMockProvider } from './providers/ConsoleMockProvider';
import { TwilioProvider } from './providers/TwilioProvider';
import { SmsTemplates } from './templates';

class SmsService {
  constructor() {
    // By default, use the mock provider to prevent actual API costs and errors during dev.
    // In production, this can be swapped based on environment variables.
    this.provider = new ConsoleMockProvider();
    
    // Example of how to switch to a real provider if env vars are present:
    // if (import.meta.env.VITE_TWILIO_SID) {
    //   this.provider = new TwilioProvider(
    //     import.meta.env.VITE_TWILIO_SID, 
    //     import.meta.env.VITE_TWILIO_AUTH_TOKEN, 
    //     import.meta.env.VITE_TWILIO_PHONE
    //   );
    // }
  }

  /**
   * Dynamically switch SMS provider at runtime if needed.
   */
  setProvider(provider) {
    this.provider = provider;
  }

  /**
   * Internal wrapper to handle errors gracefully without crashing the UI.
   */
  async _sendSafe(phone, message) {
    if (!phone || phone.length < 10) {
      console.warn("[SmsService] Invalid phone number provided:", phone);
      return { success: false, error: "Invalid phone number" };
    }

    try {
      const response = await this.provider.sendSms(phone, message);
      return { success: true, response };
    } catch (error) {
      console.error(`[SmsService] Failed to send SMS to ${phone}`, error);
      // Return false instead of throwing so it doesn't break the UI workflow
      return { success: false, error: error.message };
    }
  }

  /**
   * Sends a payment receipt.
   */
  async sendPaymentReceipt(tx) {
    const message = SmsTemplates.paymentReceipt(tx);
    return this._sendSafe(tx.phone, message);
  }

  /**
   * Sends a balance due reminder.
   */
  async sendBalanceDue(tx, balance) {
    const message = SmsTemplates.balanceDue(tx, balance);
    return this._sendSafe(tx.phone, message);
  }
}

export const smsService = new SmsService();
