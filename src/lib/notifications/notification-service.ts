import { Resend } from "resend";
import prisma from "@/lib/db";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

async function sendEmailViaResend({ to, subject, html }: SendEmailParams): Promise<boolean> {
  if (!resend) {
    console.warn("[Notification] Resend not configured, skipping email to:", to);
    return false;
  }
  try {
    const { error } = await resend.emails.send({
      from: "EPC Platform <noreply@3inautoparts.com>",
      to,
      subject,
      html,
    });
    if (error) {
      console.error("[Notification] Resend send error:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Notification] Resend exception:", err);
    return false;
  }
}

export async function sendInquiryNotification(
  supplierEmail: string,
  supplierName: string,
  inquiryId: string,
  vin: string | null,
  partOem: string | null,
  quantity: number,
  notes: string | null,
  notificationId: string
) {
  const subject = `新询价通知 #${inquiryId.slice(0, 8)}`;
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #1e40af;">新询价通知</h2>
      <p>尊敬的 ${supplierName}，您收到一条新的零件询价：</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
        <tr><td style="padding: 8px; border: 1px solid #e5e7eb; background: #f9fafb; width: 120px;">询价编号</td><td style="padding: 8px; border: 1px solid #e5e7eb;">#${inquiryId.slice(0, 12)}</td></tr>
        ${vin ? `<tr><td style="padding: 8px; border: 1px solid #e5e7eb; background: #f9fafb;">VIN</td><td style="padding: 8px; border: 1px solid #e5e7eb;">${vin}</td></tr>` : ''}
        ${partOem ? `<tr><td style="padding: 8px; border: 1px solid #e5e7eb; background: #f9fafb;">OEM</td><td style="padding: 8px; border: 1px solid #e5e7eb;">${partOem}</td></tr>` : ''}
        <tr><td style="padding: 8px; border: 1px solid #e5e7eb; background: #f9fafb;">数量</td><td style="padding: 8px; border: 1px solid #e5e7eb;">${quantity}</td></tr>
        ${notes ? `<tr><td style="padding: 8px; border: 1px solid #e5e7eb; background: #f9fafb;">备注</td><td style="padding: 8px; border: 1px solid #e5e7eb;">${notes}</td></tr>` : ''}
      </table>
      <p style="color: #6b7280;">请登录商家后台查看详情并提交报价。</p>
    </div>`;

  const success = await sendEmailViaResend({ to: supplierEmail, subject, html });
  if (success) {
    await prisma.notification.update({
      where: { id: notificationId },
      data: { status: "SENT", sentAt: new Date() },
    });
  } else {
    await prisma.notification.update({
      where: { id: notificationId },
      data: { status: "FAILED" },
    });
  }
  return success;
}

// processPendingNotifications — 批量处理失败重试
export async function processPendingNotifications() {
  const pending = await prisma.notification.findMany({
    where: { status: "PENDING" },
    take: 50,
  });
  if (pending.length === 0) return { processed: 0, sent: 0, failed: 0 };

  let sent = 0;
  let failed = 0;

  for (const n of pending) {
    const vinMatch = n.content.match(/VIN:\s*(\S+)/);
    const oemMatch = n.content.match(/OEM:\s*(\S+)/);
    const qtyMatch = n.content.match(/数量:\s*(\d+)/);
    const notesMatch = n.content.match(/备注:\s*(.+)/);

    const vin = vinMatch ? vinMatch[1] : null;
    const partOem = oemMatch ? oemMatch[1] : null;
    const quantity = qtyMatch ? parseInt(qtyMatch[1]) : 1;
    const notes = notesMatch ? notesMatch[1].trim() : null;

    const success = await sendInquiryNotification(
      n.recipient,
      n.recipient,
      n.subject.replace("新询价 #", ""),
      vin,
      partOem,
      quantity,
      notes,
      n.id
    );
    if (success) sent++;
    else failed++;
  }
  return { processed: pending.length, sent, failed };
}