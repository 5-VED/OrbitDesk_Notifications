import { Kafka, Consumer } from 'kafkajs';
import logger from '../Config/Logger';
import { config } from '../Config/config';
import { Orchestrator } from '../Orchestrator/orchestrator.service';

const AUTH_TOPICS = ['user-signup', 'otp'];

const TICKET_TOPICS = [
    'ticket-created',
    'ticket-assigned',
    'ticket-commented',
    'ticket-status-changed',
    'sla-warning',
    'sla-breach',
];

const ALL_TOPICS = [...AUTH_TOPICS, ...TICKET_TOPICS];

interface TicketEventPayload {
    event_type: string;
    ticket_id: string;
    ticket_subject: string;
    ticket_priority?: string;
    requester?: { id: string; email: string; name: string };
    assignee?: { id: string; email: string; name: string };
    author?: { id: string; email: string; name: string };
    recipients?: Array<{ id: string; email: string; name: string }>;
    ticket_url?: string;
    old_status?: string;
    new_status?: string;
    comment_body?: string;
    is_public?: boolean;
    minutes_remaining?: number;
    [key: string]: any;
}

export async function startNotificationWorker(): Promise<void> {
    const brokers = String(config.kafka.brokers)
        .split(',')
        .map((b) => b.trim())
        .filter(Boolean);
    const clientId = process.env.KAFKA_CLIENT_ID || 'notification-service';
    const groupId = 'notification-group';

    const kafka = new Kafka({ clientId, brokers });
    const consumer: Consumer = kafka.consumer({ groupId });

    await consumer.connect();
    logger.info('Notification Worker connected to Kafka');

    for (const topic of ALL_TOPICS) {
        await consumer.subscribe({ topic, fromBeginning: false });
    }
    logger.info(`Subscribed to ${ALL_TOPICS.length} topics: ${ALL_TOPICS.join(', ')}`);

    await consumer.run({
        eachMessage: async ({ topic, message }) => {
            try {
                if (!message?.value) {
                    logger.warn('Empty message received, skipping...');
                    return;
                }

                const payload = JSON.parse(message.value.toString());
                logger.info(`Received event on topic: ${topic}`);

                if (AUTH_TOPICS.includes(topic)) {
                    await handleAuthEvent(topic, payload);
                } else {
                    await handleTicketEvent(topic, payload as TicketEventPayload);
                }

                logger.info(`Processed ${topic} event successfully`);
            } catch (error) {
                logger.error(`Failed to process message from ${topic}:`, error);
            }
        },
    });

    const shutdown = async () => {
        try {
            await consumer.disconnect();
            logger.info('Notification Worker disconnected gracefully');
        } finally {
            process.exit(0);
        }
    };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
}

// ============================================
// AUTH EVENT HANDLERS
// ============================================

async function handleAuthEvent(topic: string, payload: any): Promise<void> {
    switch (topic) {
        case 'user-signup':
            await Orchestrator.handleEmailEvent('user-signup', {
                _id: payload.user_id,
                email: payload.email,
            });
            break;

        case 'otp':
            await Orchestrator.handleEmailEvent('otp', {
                email: payload.email,
                otp: payload.otp,
                name: payload.name,
                expiresIn:'2',
            });
            break;

        default:
            logger.warn(`Unhandled auth topic: ${topic}`);
    }
}

// ============================================
// TICKET EVENT HANDLERS
// ============================================

async function handleTicketEvent(topic: string, payload: TicketEventPayload): Promise<void> {
    switch (topic) {
        case 'ticket-created':
            if (payload.assignee?.email) {
                await Orchestrator.handleEmailEvent('ticket-created', {
                    recipient_email: payload.assignee.email,
                    recipient_name: payload.assignee.name,
                    ticket_id: payload.ticket_id,
                    ticket_subject: payload.ticket_subject,
                    ticket_priority: payload.ticket_priority,
                    requester_name: payload.requester?.name,
                    ticket_url: payload.ticket_url,
                });
            }
            break;

        case 'ticket-assigned':
            if (payload.assignee?.email) {
                await Orchestrator.handleEmailEvent('ticket-assigned', {
                    recipient_email: payload.assignee.email,
                    recipient_name: payload.assignee.name,
                    ticket_id: payload.ticket_id,
                    ticket_subject: payload.ticket_subject,
                    ticket_priority: payload.ticket_priority,
                    assigned_by: payload.assigned_by?.name || 'System',
                    ticket_url: payload.ticket_url,
                });
            }
            break;

        case 'ticket-commented':
            if (!payload.is_public) {
                logger.info(`Skipping notification for internal comment on ticket: ${payload.ticket_id}`);
                return;
            }
            if (payload.recipients && payload.recipients.length > 0) {
                for (const recipient of payload.recipients) {
                    if (recipient.email !== payload.author?.email) {
                        await Orchestrator.handleEmailEvent('ticket-commented', {
                            recipient_email: recipient.email,
                            recipient_name: recipient.name,
                            ticket_id: payload.ticket_id,
                            ticket_subject: payload.ticket_subject,
                            comment_preview: payload.comment_body,
                            author_name: payload.author?.name,
                            ticket_url: payload.ticket_url,
                        });
                    }
                }
            }
            break;

        case 'ticket-status-changed':
            if ((payload.new_status === 'solved' || payload.new_status === 'closed') && payload.requester_email) {
                await Orchestrator.handleEmailEvent('ticket-resolved', {
                    recipient_email: payload.requester_email,
                    ticket_id: payload.ticket_id,
                    ticket_subject: payload.ticket_subject,
                    new_status: payload.new_status,
                    ticket_url: payload.ticket_url,
                });
            }
            break;

        case 'sla-warning':
            if (payload.assignee_email) {
                await Orchestrator.handleEmailEvent('sla-warning', {
                    recipient_email: payload.assignee_email,
                    ticket_id: payload.ticket_id,
                    ticket_subject: payload.ticket_subject,
                    ticket_priority: payload.ticket_priority,
                    minutes_remaining: payload.minutes_remaining,
                    ticket_url: payload.ticket_url,
                });
            }
            break;

        case 'sla-breach':
            if (payload.assignee_email) {
                await Orchestrator.handleEmailEvent('sla-breach', {
                    recipient_email: payload.assignee_email,
                    ticket_id: payload.ticket_id,
                    ticket_subject: payload.ticket_subject,
                    ticket_priority: payload.ticket_priority,
                    ticket_url: payload.ticket_url,
                });
            }
            break;

        default:
            logger.warn(`Unhandled ticket topic: ${topic}`);
    }
}
