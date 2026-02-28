import mongoose, { Schema, Document } from 'mongoose';

/**
 * Notification Log Model
 * For tracking delivery status and audit trail of all notifications
 */
export interface INotificationLog extends Document {
	// Event identification
	eventType: string;
	eventId?: string; // Idempotency key (Kafka message ID)

	// Channel and recipient
	channel: 'email' | 'push' | 'inapp' | 'sms' | 'webhook';
	recipient: string; // Email address / device token / user ID
	recipientUserId?: string;

	// Content
	subject?: string;
	templateId?: string;
	payload: Record<string, any>;

	// Delivery status
	priority: number;
	status: 'pending' | 'queued' | 'sent' | 'delivered' | 'failed' | 'bounced';
	attempts: number;
	lastAttemptAt?: Date;
	sentAt?: Date;
	deliveredAt?: Date;
	failureReason?: string;

	// Metadata
	metadata?: Record<string, any>;
	expiresAt?: Date;

	// Audit fields
	isActive: boolean;
	isDeleted: boolean;
	createdAt: Date;
	updatedAt: Date;
}

const NotificationLogSchema = new Schema<INotificationLog>(
	{
		eventType: {
			type: String,
			required: true,
			index: true,
		},
		eventId: {
			type: String,
			unique: true,
			sparse: true, // Allow null values
		},
		channel: {
			type: String,
			enum: ['email', 'push', 'inapp', 'sms', 'webhook'],
			required: true,
		},
		recipient: {
			type: String,
			required: true,
		},
		recipientUserId: {
			type: String,
			index: true,
		},
		subject: {
			type: String,
		},
		templateId: {
			type: String,
		},
		payload: {
			type: Schema.Types.Mixed,
			default: {},
		},
		priority: {
			type: Number,
			default: 2, // 1=low, 2=normal, 3=high, 4=urgent
		},
		status: {
			type: String,
			enum: ['pending', 'queued', 'sent', 'delivered', 'failed', 'bounced'],
			default: 'pending',
			index: true,
		},
		attempts: {
			type: Number,
			default: 0,
		},
		lastAttemptAt: {
			type: Date,
		},
		sentAt: {
			type: Date,
		},
		deliveredAt: {
			type: Date,
		},
		failureReason: {
			type: String,
		},
		metadata: {
			type: Schema.Types.Mixed,
		},
		expiresAt: {
			type: Date,
			index: { expires: 0 }, // TTL index
		},
		isActive: {
			type: Boolean,
			default: true,
		},
		isDeleted: {
			type: Boolean,
			default: false,
		},
	},
	{
		timestamps: true,
		collection: 'Notification_Logs',
	}
);

// Compound indexes for efficient queries
NotificationLogSchema.index({ status: 1, attempts: 1, lastAttemptAt: 1 }); // Retry queue
NotificationLogSchema.index({ recipientUserId: 1, createdAt: -1 }); // User history
NotificationLogSchema.index({ eventType: 1, createdAt: -1 }); // Event analytics

export const NotificationLog = mongoose.model<INotificationLog>('NotificationLog', NotificationLogSchema);

