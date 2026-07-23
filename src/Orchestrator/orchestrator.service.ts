import { EmailAdapter } from '../Channels/email.adapter';
import { SmsAdapter } from '../Channels/sms.adapter';
import { TemplateService } from '../Templates/templates';
import logger from '../Config/Logger';
import { SignupPayload, OtpPayload, LoginPayload, TicketPayload } from '../Common/interfaces/IOrchestrator';
import { EVENT_CHANNEL_MAP, Channel } from '../Config/channelMap';

export class Orchestrator {
    static async handleNotifications(eventType: string, payload: any) {
        logger.info(`🔔 Processing notification event: ${eventType}`);
        const channels = EVENT_CHANNEL_MAP[eventType] ?? ['email'];

        const results = await Promise.allSettled(channels.map(channel => this.dispatchToChannel(channel, eventType, payload)));

        results.forEach((result, i) => {
            if (result.status === 'rejected') {
                logger.error(`Notification failed on channel ${channels[i]} for event ${eventType}:`, result.reason);
            }
        });
    }

    private static async dispatchToChannel(channel: Channel, eventType: string, payload: any): Promise<void> {
        switch (channel) {
            case 'email':
                return this.sendEmailForEvent(eventType, payload);
            case 'sms':
                return this.sendSmsForEvent(eventType, payload);
            case 'push':
            // return this.sendPushForEvent(eventType, payload);
        }
    }

    /**
     * Main entry point for handling email events.
     * Routes events to appropriate handlers based on event type.
     */
    static async sendEmailForEvent(eventType: string, payload: any): Promise<void> {
        logger.info(`📧 Processing email event: ${eventType}`);

        switch (eventType) {
            // Auth events
            case 'user-signup':
                await this.handleWelcomeEmail(payload);
                break;
            case 'otp':
                await this.handleOtpEmail(payload);
                break;
            case 'login_notification':
                await this.handleLoginNotification(payload);
                break;
            case 'password_reset':
                await this.handlePasswordReset(payload);
                break;
            // Ticket events
            case 'ticket-created':
                await this.handleTicketCreatedEmail(payload);
                break;
            case 'ticket-assigned':
                await this.handleTicketAssignedEmail(payload);
                break;
            case 'ticket-commented':
                await this.handleTicketCommentedEmail(payload);
                break;
            case 'ticket-resolved':
                await this.handleTicketResolvedEmail(payload);
                break;
            case 'ticket-status-changed':
                await this.handleTicketStatusChangedEmail(payload);
                break;

            // SLA events
            case 'sla-warning':
                await this.handleSlaWarningEmail(payload);
                break;
            case 'sla-breach':
                await this.handleSlaBreachEmail(payload);
                break;

            default:
                logger.warn(`Unknown email event type: ${eventType}`);
                break;
        }
    }

    // ============================================
    // PUSH — new
    // ============================================
    private static async sendPushForEvent(eventType: string, payload: any): Promise<void> {
        switch (eventType) {
            case 'ticket-created':
            // return this.handleTicketCreatedPush(payload);
            default:
                logger.warn(`No push handler for event: ${eventType}`);
        }
    }
    // ============================================
    // SMS — new
    // ============================================
    private static async sendSmsForEvent(eventType: string, payload: any): Promise<void> {
        switch (eventType) {
            case 'otp':
                return this.handleOtpSms(payload);
            default:
                logger.warn(`No SMS handler for event: ${eventType}`);
        }
    }

    // ============================================
    // AUTH EMAIL HANDLERS
    // ============================================
    /**
     * Send welcome email to new users
     */
    private static async handleWelcomeEmail(payload: SignupPayload): Promise<void> {
        const { _id, email, name } = payload;

        logger.info(`Sending welcome email to: ${email}`);

        try {
            const subject = 'Welcome to OrbitDesk - Your Support Journey Begins!';
            const templateData = {
                _id,
                email,
                name: name || email.split('@')[0],
                signupDate: new Date().toLocaleDateString(),
                dashboardUrl: process.env.FRONTEND_URL || 'http://localhost:5173/dashboard',
            };

            const { html } = await TemplateService.renderEmail('user-signup', templateData);
            await EmailAdapter.send(email, subject, html);

            logger.info(`✅ Welcome email sent successfully to: ${email}`);
        } catch (error) {
            logger.error(`❌ Failed to send welcome email to ${email}:`, error);
            throw error;
        }
    }

    /**
     * Send OTP verification email
     */
    private static async handleOtpEmail(payload: OtpPayload): Promise<void> {
        const { email, otp, name } = payload;

        logger.info(`Sending OTP email to: ${email}`);

        try {
            const templateData = {
                otp,
                email,
                name: name || email.split('@')[0],
                expiresIn: '2',
            };

            const { subject, html } = await TemplateService.renderEmail('send_otp', templateData);
            await EmailAdapter.send(email, subject, html);

            logger.info(`✅ OTP email sent successfully to: ${email}`);
        } catch (error) {
            logger.error(`❌ Failed to send OTP email to ${email}:`, error);
            throw error;
        }
    }

    /**
     * Send login notification email
     */
    private static async handleLoginNotification(payload: LoginPayload): Promise<void> {
        const { email, name, loginTime, device } = payload;

        logger.info(`Sending login notification to: ${email}`);

        try {
            const subject = 'New Login to Your OrbitDesk Account';
            const html = `
        <p>Hello ${name || 'User'},</p>
        <p>A new login was detected on your OrbitDesk account.</p>
        <p><strong>Time:</strong> ${loginTime || new Date().toLocaleString()}</p>
        <p><strong>Device:</strong> ${device || 'Unknown'}</p>
        <p>If this wasn't you, please secure your account immediately.</p>
        <p>Best regards,<br>OrbitDesk Security Team</p>
      `;

            await EmailAdapter.send(email, subject, html);
            logger.info(`✅ Login notification sent to: ${email}`);
        } catch (error) {
            logger.error(`❌ Failed to send login notification to ${email}:`, error);
            throw error;
        }
    }

    /**
     * Send password reset email
     */
    private static async handlePasswordReset(payload: { email: string; resetLink: string; name?: string }): Promise<void> {
        const { email, resetLink, name } = payload;

        logger.info(`Sending password reset email to: ${email}`);

        try {
            const subject = 'Reset Your OrbitDesk Password';
            const html = `
        <p>Hello ${name || 'User'},</p>
        <p>You requested to reset your password. Click the link below to proceed:</p>
        <p><a href="${resetLink}" style="background: #667eea; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a></p>
        <p>This link will expire in 1 hour.</p>
        <p>If you didn't request this, please ignore this email.</p>
        <p>Best regards,<br>OrbitDesk Team</p>
      `;

            await EmailAdapter.send(email, subject, html);
            logger.info(`✅ Password reset email sent to: ${email}`);
        } catch (error) {
            logger.error(`❌ Failed to send password reset email to ${email}:`, error);
            throw error;
        }
    }

    // ============================================
    // TICKET EMAIL HANDLERS
    // ============================================
    /**
     * Send ticket created notification to assigned agent
     */
    private static async handleTicketCreatedEmail(payload: TicketPayload): Promise<void> {
        const { recipient_email, recipient_name, ticket_id, ticket_subject, ticket_priority, requester_name, ticket_url } = payload;

        logger.info(`Sending ticket created email to: ${recipient_email}`);
        console.log('===== 2 ticket create  event ======');
        try {
            const { subject, html } = await TemplateService.renderEmail('ticket-created', {
                recipient_name: recipient_name || 'Agent',
                ticket_id,
                ticket_subject,
                ticket_priority: ticket_priority || 'normal',
                requester_name: requester_name || 'Customer',
                ticket_url: ticket_url || '#',
            });

            await EmailAdapter.send(recipient_email, subject, html);
            logger.info(`✅ Ticket created email sent to: ${recipient_email}`);
        } catch (error) {
            logger.error(`❌ Failed to send ticket created email to ${recipient_email}:`, error);
            throw error;
        }
    }

    /**
     * Send ticket assigned notification
     */
    private static async handleTicketAssignedEmail(payload: TicketPayload): Promise<void> {
        const { recipient_email, recipient_name, ticket_id, ticket_subject, ticket_priority, assigned_by, ticket_url } = payload;

        logger.info(`Sending ticket assigned email to: ${recipient_email}`);

        try {
            const { subject, html } = await TemplateService.renderEmail('ticket-assigned', {
                recipient_name: recipient_name || 'Agent',
                ticket_id,
                ticket_subject,
                ticket_priority: ticket_priority || 'normal',
                assigned_by: assigned_by || 'System',
                ticket_url: ticket_url || '#',
            });

            await EmailAdapter.send(recipient_email, subject, html);
            logger.info(`✅ Ticket assigned email sent to: ${recipient_email}`);
        } catch (error) {
            logger.error(`❌ Failed to send ticket assigned email to ${recipient_email}:`, error);
            throw error;
        }
    }

    /**
     * Send ticket commented notification
     */
    private static async handleTicketCommentedEmail(payload: TicketPayload): Promise<void> {
        const { recipient_email, recipient_name, ticket_id, ticket_subject, comment_preview, author_name, ticket_url } = payload;

        logger.info(`Sending ticket comment email to: ${recipient_email}`);

        try {
            const { subject, html } = await TemplateService.renderEmail('ticket-commented', {
                recipient_name: recipient_name || 'User',
                ticket_id,
                ticket_subject,
                comment_preview: comment_preview || '',
                author_name: author_name || 'Someone',
                ticket_url: ticket_url || '#',
            });

            await EmailAdapter.send(recipient_email, subject, html);
            logger.info(`✅ Ticket comment email sent to: ${recipient_email}`);
        } catch (error) {
            logger.error(`❌ Failed to send ticket comment email to ${recipient_email}:`, error);
            throw error;
        }
    }

    /**
     * Send ticket resolved notification
     */
    private static async handleTicketResolvedEmail(payload: TicketPayload): Promise<void> {
        const { recipient_email, ticket_id, ticket_subject, new_status, ticket_url } = payload;

        logger.info(`Sending ticket resolved email to: ${recipient_email}`);

        try {
            const { subject, html } = await TemplateService.renderEmail('ticket-resolved', {
                ticket_id,
                ticket_subject,
                new_status: new_status || 'solved',
                ticket_url: ticket_url || '#',
            });

            await EmailAdapter.send(recipient_email, subject, html);
            logger.info(`✅ Ticket resolved email sent to: ${recipient_email}`);
        } catch (error) {
            logger.error(`❌ Failed to send ticket resolved email to ${recipient_email}:`, error);
            throw error;
        }
    }

    /**
     * Send ticket status changed notification
     */
    private static async handleTicketStatusChangedEmail(payload: TicketPayload): Promise<void> {
        const { recipient_email, ticket_id, ticket_subject, new_status, ticket_url } = payload;
        logger.info(`Sending ticket status changed email to: ${recipient_email}`);

        try {
            const subject = `Ticket #${ticket_id} - Status Updated`;
            const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #667eea;">Ticket Status Updated</h2>
          <p>The status of your ticket has been updated:</p>
          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Ticket:</strong> ${ticket_subject}</p>
            <p><strong>New Status:</strong> <span style="text-transform: capitalize; color: #28a745;">${new_status}</span></p>
          </div>
          <a href="${ticket_url}" style="display: inline-block; background: #667eea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">View Ticket</a>
        </div>
      `;

            await EmailAdapter.send(recipient_email, subject, html);
            logger.info(`✅ Ticket status changed email sent to: ${recipient_email}`);
        } catch (error) {
            logger.error(`❌ Failed to send ticket status changed email to ${recipient_email}:`, error);
            throw error;
        }
    }

    // ============================================
    // SLA EMAIL HANDLERS
    // ============================================
    /**
     * Send SLA warning notification
     */
    private static async handleSlaWarningEmail(payload: TicketPayload): Promise<void> {
        const { recipient_email, ticket_id, ticket_subject, ticket_priority, minutes_remaining, ticket_url } = payload;

        logger.info(`Sending SLA warning email to: ${recipient_email}`);

        try {
            const { subject, html } = await TemplateService.renderEmail('sla-warning', {
                ticket_id,
                ticket_subject,
                ticket_priority: ticket_priority || 'normal',
                minutes_remaining: minutes_remaining || 30,
                ticket_url: ticket_url || '#',
            });

            await EmailAdapter.send(recipient_email, subject, html);
            logger.info(`✅ SLA warning email sent to: ${recipient_email}`);
        } catch (error) {
            logger.error(`❌ Failed to send SLA warning email to ${recipient_email}:`, error);
            throw error;
        }
    }

    /**
     * Send SLA breach notification
     */
    private static async handleSlaBreachEmail(payload: TicketPayload): Promise<void> {
        const { recipient_email, ticket_id, ticket_subject, ticket_priority, ticket_url } = payload;

        logger.info(`Sending SLA breach email to: ${recipient_email}`);

        try {
            const { subject, html } = await TemplateService.renderEmail('sla-breach', {
                ticket_id,
                ticket_subject,
                ticket_priority: ticket_priority || 'normal',
                ticket_url: ticket_url || '#',
            });

            await EmailAdapter.send(recipient_email, subject, html);
            logger.info(`✅ SLA breach email sent to: ${recipient_email}`);
        } catch (error) {
            logger.error(`❌ Failed to send SLA breach email to ${recipient_email}:`, error);
            throw error;
        }
    }

    private static async handleOtpSms(payload: any): Promise<void> {
        const { phone, otp, name } = payload;
        if (!phone) {
            logger.warn(`No phone number for OTP SMS, skipping. user: ${payload._id ?? payload.email}`);
            return;
        }

        const body = `Your OrbitDesk verification code is ${otp}. It expires in 2 minutes.`;
        const result = await SmsAdapter.send(phone, body);
        if (!result.success) throw new Error(result.error);
    }
}
