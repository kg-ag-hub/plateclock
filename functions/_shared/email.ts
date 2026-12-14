import type { Env } from './auth';

export interface SendCodeResult {
  sent: boolean;
  error?: string;
}

export async function sendVerificationCodeEmail(
  env: Env,
  toEmail: string,
  code: string
): Promise<SendCodeResult> {
  const apiKey = env.RESEND_API_KEY?.trim();
  const fromAddress = env.EMAIL_FROM?.trim() || 'PlateClock <login@plateclock.org>';

  if (!apiKey) {
    return {
      sent: false,
      error:
        'Email delivery is not configured yet (RESEND_API_KEY secret missing on Cloudflare Pages).',
    };
  }

  const subject = `Your PlateClock sign-in code: ${code}`;
  const text = [
    `Your PlateClock sign-in code is ${code}.`,
    '',
    'Enter this 6-digit code on plateclock.org to sign in and sync your workout plan and history across devices.',
    'This code expires in 15 minutes.',
    '',
    'If you did not request this email, you can safely ignore it.',
    '',
    '— PlateClock (https://plateclock.org)',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>PlateClock sign-in code</title>
</head>
<body style="margin:0;padding:24px 16px;background-color:#f9fafb;color:#111827;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:460px;margin:0 auto;background-color:#ffffff;border:1px solid #e5e7eb;border-radius:12px;">
    <tr>
      <td style="padding:28px 28px 24px;">
        <p style="margin:0 0 12px;font-size:13px;font-weight:700;color:#4b5563;">PlateClock</p>
        <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#111827;">Your sign-in code</h1>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#374151;">
          Enter this 6-digit code in PlateClock to verify your email and sync your workouts across devices:
        </p>
        <div style="margin:0 0 20px;padding:16px;background-color:#f3f4f6;border-radius:8px;text-align:center;">
          <span style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:32px;font-weight:700;letter-spacing:0.24em;color:#111827;">${code}</span>
        </div>
        <p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#6b7280;">
          This code expires in 15 minutes.
        </p>
        <p style="margin:0;font-size:12px;line-height:1.5;color:#9ca3af;">
          If you didn't request this code, you can safely ignore this email.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [toEmail],
        subject,
        text,
        html,
        headers: {
          'X-Entity-Ref-ID': crypto.randomUUID(),
        },
      }),
    });

    if (!res.ok) {
      return {
        sent: false,
        error: 'Could not deliver the sign-in code email right now. Please try again in a minute.',
      };
    }

    return { sent: true };
  } catch {
    return {
      sent: false,
      error: 'Temporary network error sending sign-in code. Please try again.',
    };
  }
}
