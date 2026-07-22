import logger from '../Config/Logger';
import { config } from '../Config/config';
import client from '../Config/twillio';

export class SmsAdapter {
    static async send(to: string, body: string): Promise<any> {
        try {
            const result = await client.messages.create({
                body: 'message',
                from: config.twillio.TWILIO_PHONE_NUMBER as string,
                to: to, // e.g. '+919876543210'
            });
            logger.info('Message sent:', result.sid);
            return result;
        } catch (error) {
            logger.error(`Failed to send sms to ${to}:`, error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    }
}
