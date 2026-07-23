import { getMessaging, Message } from 'firebase-admin/messaging';
import firebaseApp from '../Config/firebase';
import logger from '../Config/Logger';

export interface PushSendResult {
    success: boolean;
    messageId?: string;
    error?: string;
}

export class PushAdapter {
    public static async send(message: Message): Promise<PushSendResult> {
        try {
            const response = await getMessaging(firebaseApp).send(message);
            logger.info(`Push sent successfully: ${response}`);
            return { success: true, messageId: response };
        } catch (error) {
            logger.error('Failed to send push notification:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    }
}
