/**
 * src/server/notifications/channels.ts
 *
 * Ba kênh gửi thông báo ra ngoài: email, Telegram, và log ra console khi dev.
 *
 * Mọi hàm ở đây đều **không được ném lỗi ra ngoài**. Một thông báo gửi hỏng
 * không được phép làm hỏng cả nghiệp vụ đang chạy: người dùng đã trả đồ xong
 * rồi thì việc SMTP timeout không thể làm rollback giao dịch đó.
 */

import 'server-only'
import nodemailer from 'nodemailer'
import { siteConfig } from '@/config/site'

export type OutboundMessage = {
  title: string
  body: string
  url?: string | null
}

const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER)

let transporter: nodemailer.Transporter | null = null

function getTransporter() {
  if (!hasSmtp) return null
  transporter ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT ?? 587) === 465,
    auth: { user: process.env.SMTP_USER!, pass: process.env.SMTP_PASSWORD! },
  })
  return transporter
}

/** HTML email tối giản, đọc được cả ở client không hỗ trợ CSS. */
function renderEmail(message: OutboundMessage) {
  const link = message.url ? `${siteConfig.url}${message.url}` : siteConfig.url
  return `<!doctype html>
<html lang="vi"><body style="margin:0;background:#0b1020;padding:32px 16px;font-family:system-ui,-apple-system,'Segoe UI',sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:520px;background:#111a33;border-radius:16px;overflow:hidden">
        <tr><td style="padding:24px 28px;background:linear-gradient(135deg,#4f46e5,#06b6d4)">
          <div style="color:#fff;font-size:18px;font-weight:700;letter-spacing:.3px">${siteConfig.name}</div>
          <div style="color:rgba(255,255,255,.82);font-size:13px;margin-top:2px">${siteConfig.school}</div>
        </td></tr>
        <tr><td style="padding:28px">
          <h1 style="margin:0 0 12px;color:#f1f5f9;font-size:20px;line-height:1.35">${escapeHtml(message.title)}</h1>
          <p style="margin:0 0 24px;color:#94a3b8;font-size:15px;line-height:1.65">${escapeHtml(message.body)}</p>
          <a href="${link}" style="display:inline-block;background:#4f46e5;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-size:14px;font-weight:600">Mở LostLink School</a>
        </td></tr>
        <tr><td style="padding:18px 28px;border-top:1px solid rgba(255,255,255,.08);color:#64748b;font-size:12px;line-height:1.6">
          Bạn nhận được email này vì tài khoản của bạn có hoạt động trên hệ thống tìm đồ thất lạc của trường.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`
}

function escapeHtml(input: string) {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Gửi email. Trả về true nếu đã gửi thật, false nếu chỉ log ra console. */
export async function sendEmail(to: string, message: OutboundMessage): Promise<boolean> {
  const mailer = getTransporter()
  if (!mailer) {
    console.info(`[email → ${to}] ${message.title} — ${message.body}`)
    return false
  }
  try {
    await mailer.sendMail({
      from: process.env.SMTP_FROM ?? `${siteConfig.name} <no-reply@lostlink.school>`,
      to,
      subject: message.title,
      text: `${message.body}\n\n${message.url ? siteConfig.url + message.url : siteConfig.url}`,
      html: renderEmail(message),
    })
    return true
  } catch (error) {
    console.error('[email] gửi thất bại:', error)
    return false
  }
}

/**
 * Gửi tin nhắn Telegram. Cần hai thứ: token của bot (env) và chatId của người
 * nhận (lưu ở `User.telegramChatId`, người dùng tự lấy bằng cách nhắn cho bot).
 */
export async function sendTelegram(chatId: string, message: OutboundMessage): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token) {
    console.info(`[telegram → ${chatId}] ${message.title}`)
    return false
  }
  try {
    const link = message.url ? `${siteConfig.url}${message.url}` : siteConfig.url
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        parse_mode: 'HTML',
        text: `<b>${escapeHtml(message.title)}</b>\n${escapeHtml(message.body)}\n\n${link}`,
        disable_web_page_preview: false,
      }),
      signal: AbortSignal.timeout(8000),
    })
    return response.ok
  } catch (error) {
    console.error('[telegram] gửi thất bại:', error)
    return false
  }
}
