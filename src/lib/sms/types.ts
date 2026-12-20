export interface SMSSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface SMSProvider {
  sendOTP(mobile: string, otp: string, templateId?: string): Promise<SMSSendResult>;
  sendSMS(mobile: string, message: string): Promise<SMSSendResult>;
}
