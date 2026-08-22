import { Resend } from 'resend';

let _resend;
function getResend() {
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY);
  return _resend;
}

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildHtml({ fromName, fromEmail, subject, message }) {
  return `
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333;">
      <h2 style="color: #0a192f; border-bottom: 2px solid #64ffda; padding-bottom: 10px;">
        New message from your portfolio
      </h2>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr>
          <td style="padding: 8px; font-weight: bold; width: 80px;">From:</td>
          <td style="padding: 8px;">${esc(fromName)}</td>
        </tr>
        <tr style="background: #f5f5f5;">
          <td style="padding: 8px; font-weight: bold;">Email:</td>
          <td style="padding: 8px;"><a href="mailto:${esc(fromEmail)}">${esc(fromEmail)}</a></td>
        </tr>
        <tr>
          <td style="padding: 8px; font-weight: bold;">Subject:</td>
          <td style="padding: 8px;">${esc(subject)}</td>
        </tr>
      </table>
      <h3 style="color: #0a192f;">Message:</h3>
      <div style="background: #f9f9f9; border-left: 4px solid #64ffda; padding: 16px; white-space: pre-wrap; border-radius: 4px;">
        ${esc(message)}
      </div>
      <p style="margin-top: 30px; font-size: 12px; color: #888;">
        Sent from kevencoggin.com portfolio contact form
      </p>
    </body>
    </html>
  `;
}

function buildText({ fromName, fromEmail, subject, message }) {
  return [
    `New message from your portfolio`,
    `From: ${fromName} <${fromEmail}>`,
    `Subject: ${subject}`,
    ``,
    `Message:`,
    message,
  ].join('\n');
}

export async function sendContactEmail({ fromName, fromEmail, subject, message }) {
  const { error } = await getResend().emails.send({
    from: process.env.RESEND_FROM_EMAIL,
    to: process.env.CONTACT_TO_EMAIL,
    replyTo: fromEmail,
    subject: `[Portfolio Contact] ${subject}`,
    html: buildHtml({ fromName, fromEmail, subject, message }),
    text: buildText({ fromName, fromEmail, subject, message }),
  });

  if (error) {
    throw new Error(`Email delivery failed: ${error.message}`);
  }
}
