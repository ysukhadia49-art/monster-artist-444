import { Resend } from 'resend';

function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey.startsWith('re_xxx')) return null;
  return new Resend(apiKey);
}

export async function sendOrderConfirmationEmail(params: {
  to: string;
  orderNumber: string;
  customerName: string;
  totalFormatted: string;
  paymentMethod: string;
}) {
  const resend = getResendClient();
  const from = process.env.RESEND_FROM_EMAIL || 'orders@monsterartist444.in';

  if (!resend) {
    console.info('[Email skipped - RESEND_API_KEY not configured]', params);
    return { sent: false, reason: 'RESEND_API_KEY_NOT_CONFIGURED' };
  }

  try {
    await resend.emails.send({
      from: `MONSTER ARTIST 444 <${from}>`,
      to: params.to,
      subject: `Order Confirmed — ${params.orderNumber} | MONSTER ARTIST 444`,
      html: `
        <div style="background:#080808;color:#ffffff;padding:32px;font-family:Arial,sans-serif;">
          <h1 style="letter-spacing:2px;font-size:22px;margin:0 0 8px;">MONSTER ARTIST 444</h1>
          <p style="color:#B6FF00;font-size:12px;letter-spacing:2px;margin:0 0 24px;">NOT JUST A CAN. IT'S ART.</p>
          <p>Hi ${params.customerName},</p>
          <p>Thank you for your order <strong>${params.orderNumber}</strong>.</p>
          <p>Total: <strong>${params.totalFormatted}</strong> (${params.paymentMethod.toUpperCase()})</p>
          <p style="color:#999999;font-size:13px;margin-top:24px;">You can track your order status anytime from your account page.</p>
        </div>
      `,
    });
    return { sent: true };
  } catch (err) {
    console.error('[Resend Error]', err);
    return { sent: false, reason: 'SEND_FAILED' };
  }
}

export async function sendCustomQuoteEmail(params: {
  to: string;
  requestNumber: string;
  customerName: string;
  quotedPriceFormatted: string;
  adminNotes?: string | null;
}) {
  const resend = getResendClient();
  const from = process.env.RESEND_FROM_EMAIL || 'orders@monsterartist444.in';

  if (!resend) {
    console.info('[Custom quote email skipped - RESEND_API_KEY not configured]', params);
    return { sent: false, reason: 'RESEND_API_KEY_NOT_CONFIGURED' };
  }

  try {
    await resend.emails.send({
      from: `MONSTER ARTIST 444 <${from}>`,
      to: params.to,
      subject: `Custom Artwork Quote Ready — ${params.requestNumber}`,
      html: `
        <div style="background:#080808;color:#ffffff;padding:32px;font-family:Arial,sans-serif;">
          <h1 style="letter-spacing:2px;font-size:22px;margin:0 0 8px;">MONSTER ARTIST 444</h1>
          <p>Hi ${params.customerName},</p>
          <p>Your custom artwork request <strong>${params.requestNumber}</strong> has been reviewed.</p>
          <p>Quoted Price: <strong style="color:#B6FF00;">${params.quotedPriceFormatted}</strong></p>
          ${params.adminNotes ? `<p>Studio Notes: ${params.adminNotes}</p>` : ''}
          <p>Log in to your account to accept the quotation and proceed.</p>
        </div>
      `,
    });
    return { sent: true };
  } catch (err) {
    console.error('[Resend Quote Error]', err);
    return { sent: false, reason: 'SEND_FAILED' };
  }
}
