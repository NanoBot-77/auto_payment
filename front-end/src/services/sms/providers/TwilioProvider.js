import { SmsProvider } from './SmsProvider';

export class TwilioProvider extends SmsProvider {
  constructor(accountSid, authToken, fromNumber) {
    super();
    this.accountSid = accountSid;
    this.authToken = authToken;
    this.fromNumber = fromNumber;
  }

  async sendSms(phone, message) {
    // In a real MERN app, this would be an API call to your Node.js backend.
    // For demonstration of the abstraction, here is the raw Twilio REST call.
    // WARNING: Storing auth tokens in frontend is insecure for production.
    
    const url = `https://api.twilio.com/2010-04-01/Accounts/${this.accountSid}/Messages.json`;
    
    const body = new URLSearchParams({
      To: `+91${phone}`,
      From: this.fromNumber,
      Body: message
    });

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': 'Basic ' + btoa(`${this.accountSid}:${this.authToken}`)
      },
      body: body
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Twilio SMS failed');
    }

    return response.json();
  }
}
