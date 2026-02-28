import { Kafka, Consumer } from 'kafkajs';
import logger from '../Config/Logger';
import { config } from '../Config/config';
import { Orchestrator } from '../Orchestrator/orchestrator.service';

// Kafka Topics for ticket events
const TICKET_TOPICS = [
    'ticket-created',
    'ticket-assigned',
    'ticket-commented',
    'ticket-status-changed',

    'sla-warning',
    'sla-breach',
];

interface TicketEventPayload {
    event_type: string;
    ticket_id: string;
    ticket_subject: string;
    ticket_priority?: string;
    requester?: {
        id: string;
        email: string;
        name: string;
    };
    assignee?: {
        id: string;
        email: string;
        name: string;
    };
    author?: {
        id: string;
        email: string;
        name: string;
    };
    recipients?: Array<{
        id: string;
        email: string;
        name: string;
    }>;
    ticket_url?: string;
    old_status?: string;
    new_status?: string;
    comment_body?: string;
    is_public?: boolean;
    minutes_remaining?: number;
    [key: string]: any;
}

/**
 * Kafka consumer worker for ticket-related events.
 * Consumes events from ticket topics and triggers appropriate notifications.
 */
export async function startTicketWorker(): Promise<void> {
    const brokers = String(config.kafka.brokers).split(',').map((b) => b.trim()).filter(Boolean);
    const clientId = process.env.KAFKA_CLIENT_ID || 'notification-service';
    const groupId = 'ticket-notification-group';

    const kafka = new Kafka({ clientId, brokers });
    const consumer: Consumer = kafka.consumer({ groupId });

    try {
        await consumer.connect();
        logger.info(`✅ Ticket Worker connected to Kafka`);

        // Subscribe to all ticket topics
        for (const topic of TICKET_TOPICS) {
            await consumer.subscribe({ topic, fromBeginning: false });
            logger.info(`🎫 Ticket Worker subscribed to topic: ${topic}`);
        }

        await consumer.run({
            eachMessage: async ({ topic, partition, message }) => {
                try {
                    if (!message?.value) {
                        logger.warn('Empty message received, skipping...');
                        return;
                    }

                    const payload: TicketEventPayload = JSON.parse(message.value.toString());
                    logger.info(`📨 Received ${topic} event for ticket: ${payload.ticket_id}`);

                    // Route to appropriate handler based on topic
                    await routeTicketEvent(topic, payload);

                    logger.info(`✅ Processed ${topic} event for ticket: ${payload.ticket_id}`);
                } catch (error) {
                    logger.error(`❌ Failed to process ticket message from ${topic}:`, error);
                    // Don't throw - we don't want to crash the consumer
                }
            },
        });
    } catch (error) {
        logger.error(`❌ Ticket Worker failed to start:`, error);
        throw error;
    }

    // Graceful shutdown
    process.on('SIGINT', async () => {
        try {
            await consumer.disconnect();
            logger.info('Ticket Worker disconnected gracefully');
        } finally {
            process.exit(0);
        }
    });
}

/**
 * Route ticket events to appropriate notification handlers
 */
async function routeTicketEvent(topic: string, payload: TicketEventPayload): Promise<void> {
    switch (topic) {
        case 'ticket-created':
            await handleTicketCreated(payload);
            break;
        case 'ticket-assigned':
            await handleTicketAssigned(payload);
            break;
        case 'ticket-commented':
            await handleTicketCommented(payload);
            break;
        case 'ticket-status-changed':
            await handleTicketStatusChanged(payload);
            break;

        case 'sla-warning':
            await handleSlaWarning(payload);
            break;
        case 'sla-breach':
            await handleSlaBreach(payload);
            break;
        default:
            logger.warn(`Unknown ticket topic: ${topic}`);
    }
}

/**
 * Handle ticket created event
 */
async function handleTicketCreated(payload: TicketEventPayload): Promise<void> {
    // Notify assigned agent if exists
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

    logger.info(`📧 Ticket created notifications sent for: ${payload.ticket_id}`);
}

/**
 * Handle ticket assigned event
 */
async function handleTicketAssigned(payload: TicketEventPayload): Promise<void> {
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

    logger.info(`📧 Ticket assigned notification sent to: ${payload.assignee?.email}`);
}

/**
 * Handle ticket commented event
 */
async function handleTicketCommented(payload: TicketEventPayload): Promise<void> {
    // Only send notifications for public comments
    if (!payload.is_public) {
        logger.info(`Skipping notification for internal comment on ticket: ${payload.ticket_id}`);
        return;
    }

    // Notify all recipients
    if (payload.recipients && payload.recipients.length > 0) {
        for (const recipient of payload.recipients) {
            // Don't notify the author of their own comment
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
    logger.info(`📧 Ticket comment notifications sent for: ${payload.ticket_id}`);
}

/**
 * Handle ticket status changed event
 */
async function handleTicketStatusChanged(payload: TicketEventPayload): Promise<void> {
    // Notify if ticket is resolved or closed

    if (payload.new_status === 'solved' || payload.new_status === 'closed') {
        if (payload.requester_email) {
            await Orchestrator.handleEmailEvent('ticket-resolved', {
                recipient_email: payload.requester_email,
                ticket_id: payload.ticket_id,
                ticket_subject: payload.ticket_subject,
                new_status: payload.new_status,
                ticket_url: payload.ticket_url,
            });
        }
    }

    logger.info(`📧 Status change notification sent for ticket: ${payload.ticket_id}`);
}



/**
 * Handle SLA warning event
 */
async function handleSlaWarning(payload: TicketEventPayload): Promise<void> {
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

    logger.info(`⚠️ SLA warning notification sent for ticket: ${payload.ticket_id}`);
}

/**
 * Handle SLA breach event
 */
async function handleSlaBreach(payload: TicketEventPayload): Promise<void> {
    if (payload.assignee_email) {
        await Orchestrator.handleEmailEvent('sla-breach', {
            recipient_email: payload.assignee_email,
            ticket_id: payload.ticket_id,
            ticket_subject: payload.ticket_subject,
            ticket_priority: payload.ticket_priority,
            ticket_url: payload.ticket_url,
        });
    }

    logger.info(`🚨 SLA breach notification sent for ticket: ${payload.ticket_id}`);
}
