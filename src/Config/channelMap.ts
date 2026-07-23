export type Channel = 'sms' | 'email' | 'push';

export const EVENT_CHANNEL_MAP: Record<string, Channel[]> = {
    'user-signup': ['email'],
    otp: ['sms'], // OTP → SMS, not email
    'ticket-created': ['email', 'push'],
    'ticket-assigned': ['email', 'push'],
    'ticket-commented': ['push'],
    'ticket-status-changed': ['email'],
    'ticket-resolved': ['email'],
    'sla-warning': ['email', 'push'],
    'sla-breach': ['email', 'sms', 'push'], // urgent — hit every channel
};
