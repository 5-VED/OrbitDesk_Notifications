export type EmailEventType =
    | "user-signup"
    | "login_notification"
    | "password_reset"
    | "otp"
    | "ticket-created"
    | "ticket-assigned"
    | "ticket-commented"
    | "ticket-resolved"
    | "ticket-status-changed"
    | "sla-warning"
    | "sla-breach";

export interface SignupPayload {
    _id: string;
    email: string;
    name?: string;
}

export interface OtpPayload {
    email: string;
    otp: string;
    name?: string;
}

export interface LoginPayload {
    email: string;
    name?: string;
    loginTime?: string;
    device?: string;
}

export interface TicketPayload {
    recipient_email: string;
    recipient_name?: string;
    ticket_id: string;
    ticket_subject: string;
    ticket_priority?: string;
    ticket_url?: string;
    requester_name?: string;
    assigned_by?: string;
    author_name?: string;
    comment_preview?: string;
    new_status?: string;
    minutes_remaining?: number;
}
