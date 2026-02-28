export interface TemplateVariables {
  [key: string]: any;
}

export interface RenderedTemplate {
  subject: string;
  html: string;
}

// Base email wrapper for consistent styling
const emailWrapper = (content: string, headerColor: string = '#667eea') => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
      background-color: #f8f9fa;
    }
    .container {
      background-color: #ffffff;
      border-radius: 12px;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
      overflow: hidden;
    }
    .header {
      background: ${headerColor};
      color: white;
      padding: 30px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
    }
    .content {
      padding: 30px;
    }
    .info-box {
      background-color: #f8f9fa;
      padding: 20px;
      border-radius: 8px;
      margin: 20px 0;
      border-left: 4px solid ${headerColor};
    }
    .cta-button {
      display: inline-block;
      padding: 14px 28px;
      background: ${headerColor};
      color: white !important;
      text-decoration: none;
      border-radius: 8px;
      font-weight: 600;
      margin: 20px 0;
    }
    .footer {
      background-color: #f8f9fa;
      padding: 20px 30px;
      text-align: center;
      border-top: 1px solid #e9ecef;
      color: #6c757d;
      font-size: 12px;
    }
    .priority-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
    }
    .priority-low { background: #d4edda; color: #155724; }
    .priority-normal { background: #cce5ff; color: #004085; }
    .priority-high { background: #fff3cd; color: #856404; }
    .priority-urgent { background: #f8d7da; color: #721c24; }
  </style>
</head>
<body>
  <div class="container">
    ${content}
    <div class="footer">
      <p>This is an automated message from OrbitDesk.</p>
      <p>© 2026 OrbitDesk. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;

// Welcome Template
const welcome_template: string = emailWrapper(`
    <div class="header">
      <h1>🎉 Welcome to OrbitDesk!</h1>
    </div>
    <div class="content">
      <p>Hello <strong>{{name}}</strong>,</p>
      <p>Welcome to OrbitDesk! We're thrilled to have you join our support platform.</p>
      <div class="info-box">
        <p><strong>Email:</strong> {{email}}</p>
        <p><strong>Account Status:</strong> Active</p>
        <p><strong>Member Since:</strong> {{signupDate}}</p>
      </div>
      <div style="text-align: center;">
        <a href="{{dashboardUrl}}" class="cta-button">Get Started</a>
      </div>
      <p>If you have any questions, our support team is here to help!</p>
    </div>
`);

// Send OTP Template
const send_otp_template: string = emailWrapper(`
    <div class="header" style="background: linear-gradient(135deg, #28a745 0%, #20c997 100%);">
      <h1>🔐 Your OTP Code</h1>
    </div>
    <div class="content" style="text-align: center;">
      <p>Hello <strong>{{name}}</strong>,</p>
      <p>Here is your one-time verification code:</p>
      <div style="background: #f8f9fa; border: 2px dashed #28a745; border-radius: 12px; padding: 30px; margin: 25px 0;">
        <div style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #28a745; font-family: monospace;">{{otp}}</div>
      </div>
      <div style="background: #fff3cd; border: 1px solid #ffeaa7; color: #856404; padding: 15px; border-radius: 8px;">
        <strong>⏰ This code expires in {{expiresIn}} minutes.</strong>
      </div>
      <p style="margin-top: 20px; color: #6c757d;">If you didn't request this code, please ignore this email.</p>
    </div>
`, '#28a745');

// Ticket Created Template
const ticket_created_template: string = emailWrapper(`
    <div class="header">
      <h1>🎫 New Ticket Assigned</h1>
    </div>
    <div class="content">
      <p>Hi <strong>{{recipient_name}}</strong>,</p>
      <p>A new support ticket has been created and assigned to you.</p>
      <div class="info-box">
        <p><strong>Ticket ID:</strong> #{{ticket_id}}</p>
        <p><strong>Subject:</strong> {{ticket_subject}}</p>
        <p><strong>Priority:</strong> <span class="priority-badge priority-{{ticket_priority}}">{{ticket_priority}}</span></p>
        <p><strong>Requester:</strong> {{requester_name}}</p>
      </div>
      <div style="text-align: center;">
        <a href="{{ticket_url}}" class="cta-button">View Ticket</a>
      </div>
      <p>Please review and respond to this ticket at your earliest convenience.</p>
    </div>
`);

// Ticket Assigned Template
const ticket_assigned_template: string = emailWrapper(`
    <div class="header" style="background: linear-gradient(135deg, #17a2b8 0%, #138496 100%);">
      <h1>📋 Ticket Assigned to You</h1>
    </div>
    <div class="content">
      <p>Hi <strong>{{recipient_name}}</strong>,</p>
      <p>A ticket has been assigned to you by <strong>{{assigned_by}}</strong>.</p>
      <div class="info-box" style="border-left-color: #17a2b8;">
        <p><strong>Ticket ID:</strong> #{{ticket_id}}</p>
        <p><strong>Subject:</strong> {{ticket_subject}}</p>
        <p><strong>Priority:</strong> <span class="priority-badge priority-{{ticket_priority}}">{{ticket_priority}}</span></p>
      </div>
      <div style="text-align: center;">
        <a href="{{ticket_url}}" class="cta-button" style="background: #17a2b8;">View Ticket</a>
      </div>
    </div>
`, '#17a2b8');

// Ticket Commented Template
const ticket_commented_template: string = emailWrapper(`
    <div class="header" style="background: linear-gradient(135deg, #6f42c1 0%, #5a32a3 100%);">
      <h1>💬 New Comment on Ticket</h1>
    </div>
    <div class="content">
      <p>Hi <strong>{{recipient_name}}</strong>,</p>
      <p><strong>{{author_name}}</strong> added a comment to ticket <strong>#{{ticket_id}}</strong>.</p>
      <div class="info-box" style="border-left-color: #6f42c1;">
        <p><strong>Subject:</strong> {{ticket_subject}}</p>
        <p style="margin-top: 15px;"><strong>Comment Preview:</strong></p>
        <div style="background: white; padding: 15px; border-radius: 6px; margin-top: 10px; font-style: italic; color: #555;">
          "{{comment_preview}}..."
        </div>
      </div>
      <div style="text-align: center;">
        <a href="{{ticket_url}}" class="cta-button" style="background: #6f42c1;">View Full Conversation</a>
      </div>
    </div>
`, '#6f42c1');

// Ticket Resolved Template
const ticket_resolved_template: string = emailWrapper(`
    <div class="header" style="background: linear-gradient(135deg, #28a745 0%, #20c997 100%);">
      <h1>✅ Your Ticket Has Been Resolved</h1>
    </div>
    <div class="content">
      <p>Great news!</p>
      <p>Your support ticket has been marked as <strong style="color: #28a745;">{{new_status}}</strong>.</p>
      <div class="info-box" style="border-left-color: #28a745;">
        <p><strong>Ticket ID:</strong> #{{ticket_id}}</p>
        <p><strong>Subject:</strong> {{ticket_subject}}</p>
        <p><strong>Status:</strong> <span style="color: #28a745; font-weight: 600; text-transform: capitalize;">{{new_status}}</span></p>
      </div>
      <div style="text-align: center;">
        <a href="{{ticket_url}}" class="cta-button" style="background: #28a745;">View Ticket Details</a>
      </div>
      <p>If you feel this issue isn't fully resolved, you can reopen the ticket by replying.</p>
      <p>Thank you for using OrbitDesk!</p>
    </div>
`, '#28a745');

// SLA Warning Template
const sla_warning_template: string = emailWrapper(`
    <div class="header" style="background: linear-gradient(135deg, #ffc107 0%, #e0a800 100%);">
      <h1>⚠️ SLA Warning - Action Required</h1>
    </div>
    <div class="content">
      <p><strong>Attention!</strong></p>
      <p>A ticket is approaching its SLA deadline and requires immediate attention.</p>
      <div class="info-box" style="border-left-color: #ffc107; background: #fff3cd;">
        <p><strong>Ticket ID:</strong> #{{ticket_id}}</p>
        <p><strong>Subject:</strong> {{ticket_subject}}</p>
        <p><strong>Priority:</strong> <span class="priority-badge priority-{{ticket_priority}}">{{ticket_priority}}</span></p>
        <p style="color: #856404; font-weight: 600; font-size: 18px; margin-top: 15px;">
          ⏰ Time Remaining: {{minutes_remaining}} minutes
        </p>
      </div>
      <div style="text-align: center;">
        <a href="{{ticket_url}}" class="cta-button" style="background: #ffc107; color: #333 !important;">Take Action Now</a>
      </div>
      <p>Please respond to this ticket immediately to avoid an SLA breach.</p>
    </div>
`, '#ffc107');

// SLA Breach Template
const sla_breach_template: string = emailWrapper(`
    <div class="header" style="background: linear-gradient(135deg, #dc3545 0%, #c82333 100%);">
      <h1>🚨 SLA BREACH - Immediate Action Required</h1>
    </div>
    <div class="content">
      <p><strong style="color: #dc3545;">CRITICAL:</strong> An SLA breach has occurred.</p>
      <p>The following ticket has exceeded its SLA response time:</p>
      <div class="info-box" style="border-left-color: #dc3545; background: #f8d7da;">
        <p><strong>Ticket ID:</strong> #{{ticket_id}}</p>
        <p><strong>Subject:</strong> {{ticket_subject}}</p>
        <p><strong>Priority:</strong> <span class="priority-badge priority-{{ticket_priority}}">{{ticket_priority}}</span></p>
        <p style="color: #dc3545; font-weight: 600; font-size: 16px; margin-top: 15px;">
          🚨 SLA Status: BREACHED
        </p>
      </div>
      <div style="text-align: center;">
        <a href="{{ticket_url}}" class="cta-button" style="background: #dc3545;">Respond Immediately</a>
      </div>
      <p style="color: #721c24;">This incident will be logged. Please address this ticket immediately and escalate if necessary.</p>
    </div>
`, '#dc3545');

export class TemplateService {
  private static templates: Record<string, { subject: string; html: string }> = {
    // Auth templates
    "user-signup": {
      subject: 'Welcome to OrbitDesk - Your Support Journey Begins!',
      html: welcome_template
    },
    "send_otp": {
      subject: 'Your OTP Code - {{otp}}',
      html: send_otp_template
    },

    // Ticket templates
    "ticket-created": {
      subject: '🎫 New Ticket #{{ticket_id}}: {{ticket_subject}}',
      html: ticket_created_template
    },
    "ticket-assigned": {
      subject: '📋 Ticket Assigned: #{{ticket_id}} - {{ticket_subject}}',
      html: ticket_assigned_template
    },
    "ticket-commented": {
      subject: '💬 New Comment on Ticket #{{ticket_id}}',
      html: ticket_commented_template
    },
    "ticket-resolved": {
      subject: '✅ Ticket Resolved: #{{ticket_id}} - {{ticket_subject}}',
      html: ticket_resolved_template
    },

    // SLA templates
    "sla-warning": {
      subject: '⚠️ SLA Warning: Ticket #{{ticket_id}} needs attention',
      html: sla_warning_template
    },
    "sla-breach": {
      subject: '🚨 SLA BREACH: Ticket #{{ticket_id}} - Immediate Action Required',
      html: sla_breach_template
    },
  };

  static async renderEmail(templateName: string, variables: TemplateVariables): Promise<RenderedTemplate> {
    const template = this.templates[templateName];

    if (!template) {
      throw new Error(`Template '${templateName}' not found`);
    }

    let subject = template.subject;
    let html = template.html;

    // Replace variables in subject and html using {{variable}} pattern
    Object.keys(variables).forEach(key => {
      const regex = new RegExp(`{{${key}}}`, 'g');
      const value = String(variables[key] || '');
      subject = subject.replace(regex, value);
      html = html.replace(regex, value);
    });

    return { subject, html };
  }
}

