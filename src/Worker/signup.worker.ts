import { Kafka } from 'kafkajs';
import logger from '../Config/Logger';
import { config } from '../Config/config';
import { Orchestrator } from '../Orchestrator/orchestrator.service';

// Topic that Backend publishes to on user signup
const SIGNUP_TOPIC = 'user-signup';

interface SignupMessage {
    user_id: string;
    email: string;
}

/**
 * Kafka consumer for user-signup events.
 * Listens to the 'user-signup' topic published by Backend and triggers welcome email.
 */
export async function startSignupWorker(): Promise<void> {
    const brokers = String(config.kafka.brokers).split(',').map((b) => b.trim()).filter(Boolean);
    const clientId = process.env.KAFKA_CLIENT_ID || 'notification-service';
    const groupId = 'signup-notification-group';

    const kafka = new Kafka({ clientId, brokers });
    const consumer = kafka.consumer({ groupId });

    try {
        await consumer.connect();
        logger.info(`✅ Signup Worker connected to Kafka`);

        await consumer.subscribe({ topic: SIGNUP_TOPIC, fromBeginning: false });
        logger.info(`📧 Signup Worker subscribed to topic: ${SIGNUP_TOPIC}`);

        await consumer.run({
            eachMessage: async ({ topic, partition, message }) => {
                try {
                    if (!message?.value) {
                        logger.warn('Empty message received, skipping...');
                        return;
                    }

                    const payload: SignupMessage = JSON.parse(message.value.toString());
                    logger.info(`📨 Received signup event for user: ${payload.email}`);

                    // Map the payload to match what Orchestrator expects
                    await Orchestrator.handleEmailEvent('user-signup', {
                        _id: payload.user_id,
                        email: payload.email,
                    });

                    logger.info(`✅ Welcome email sent to: ${payload.email}`);
                } catch (error) {
                    logger.error(`❌ Failed to process signup message:`, error);
                    // Don't throw - we don't want to crash the consumer
                }
            },
        });
    } catch (error) {
        logger.error(`❌ Signup Worker failed to start:`, error);
        throw error;
    }

    // Graceful shutdown
    process.on('SIGINT', async () => {
        try {
            await consumer.disconnect();
            logger.info('Signup Worker disconnected gracefully');
        } finally {
            process.exit(0);
        }
    });
}
