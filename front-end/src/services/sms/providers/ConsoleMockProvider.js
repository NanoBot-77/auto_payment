import { SmsProvider } from './SmsProvider';

export class ConsoleMockProvider extends SmsProvider {
  async sendSms(phone, message) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ success: true, mock: true, sid: `mock_${Date.now()}` });
      }, 100); // Simulate network latency
    });
  }
}
