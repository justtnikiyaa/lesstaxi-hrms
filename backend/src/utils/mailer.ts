import nodemailer from 'nodemailer';
import { env } from '../config/env';

export interface EmailDeliveryResult {
  sent: boolean;
  configured: boolean;
  message: string;
}

function isSmtpConfigured(): boolean {
  return Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Sends onboarding login credentials to a newly created employee via SMTP.
 * Gracefully degrades without failing employee creation if SMTP is not configured
 * or if the mail server is temporarily unreachable.
 */
export async function sendEmployeeCredentialsEmail(params: {
  to: string;
  fullName: string;
  employeeId: string;
  temporaryPassword: string;
}): Promise<EmailDeliveryResult> {
  if (!isSmtpConfigured()) {
    return {
      sent: false,
      configured: false,
      message: 'SMTP is not configured. Share the temporary password manually.',
    };
  }

  const loginUrl = `${env.appUrl}/login`;
  const subject = `Welcome to LessTaxi HRMS - Your Login Credentials (${params.employeeId})`;

  const text = [
    `Hello ${params.fullName},`,
    '',
    'Your LessTaxi HRMS employee account has been created.',
    '',
    `Employee ID: ${params.employeeId}`,
    `Email: ${params.to}`,
    `Temporary Password: ${params.temporaryPassword}`,
    `Login Portal: ${loginUrl}`,
    '',
    'For security, you will be required to change this temporary password immediately after your first login.',
    '',
    'Regards,',
    'LessTaxi HR Administration',
  ].join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; max-width: 560px; margin: 0 auto; padding: 24px;">
      <div style="background: #0f172a; color: #ffffff; padding: 20px 24px; border-radius: 12px 12px 0 0;">
        <p style="margin: 0; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #f59e0b; font-weight: 700;">LessTaxi HRMS</p>
        <h1 style="margin: 6px 0 0; font-size: 20px; font-weight: 700;">Your Employee Account Is Ready</h1>
      </div>
      <div style="border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px; padding: 24px; background: #ffffff;">
        <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6;">
          Hello <strong>${escapeHtml(params.fullName)}</strong>,
        </p>
        <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #334155;">
          An administrator has created your LessTaxi HR &amp; Attendance account. Use the credentials below to sign in:
        </p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
          <tr>
            <td style="padding: 10px 14px; font-size: 12px; color: #64748b; font-weight: 600;">Employee ID</td>
            <td style="padding: 10px 14px; font-size: 14px; font-family: monospace; font-weight: 700;">${escapeHtml(params.employeeId)}</td>
          </tr>
          <tr>
            <td style="padding: 10px 14px; font-size: 12px; color: #64748b; font-weight: 600;">Work Email</td>
            <td style="padding: 10px 14px; font-size: 14px;">${escapeHtml(params.to)}</td>
          </tr>
          <tr>
            <td style="padding: 10px 14px; font-size: 12px; color: #64748b; font-weight: 600;">Temporary Password</td>
            <td style="padding: 10px 14px; font-size: 15px; font-family: monospace; font-weight: 700; color: #b45309;">${escapeHtml(params.temporaryPassword)}</td>
          </tr>
        </table>
        <p style="margin: 16px 0; font-size: 13px; color: #475569; line-height: 1.5;">
          You will be prompted to set a permanent password on your first sign-in.
        </p>
        <a href="${escapeHtml(loginUrl)}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-size: 14px; font-weight: 600;">
          Sign in to LessTaxi HRMS
        </a>
      </div>
    </div>
  `;

  try {
    const transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
      connectionTimeout: 8000,
      socketTimeout: 10000,
    });

    await transporter.sendMail({
      from: env.smtp.from,
      to: params.to,
      subject,
      text,
      html,
    });

    return {
      sent: true,
      configured: true,
      message: `Credentials emailed to ${params.to}.`,
    };
  } catch (err) {
    console.error(
      'Failed to send onboarding email:',
      err instanceof Error ? err.message : 'Unknown SMTP error',
    );
    return {
      sent: false,
      configured: true,
      message: 'Account created, but email delivery failed. Please share the password manually.',
    };
  }
}
