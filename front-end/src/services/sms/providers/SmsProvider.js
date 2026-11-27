export class SmsProvider {
  /**
   * Send an SMS to a specific phone number.
   * @param {string} phone - The recipient's phone number.
   * @param {string} message - The SMS message body.
   * @returns {Promise<any>}
   */
  async sendSms(phone, message) {
    throw new Error("sendSms() must be implemented by subclass.");
  }
}
