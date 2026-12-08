/**
 * Contact form handler – runs as a Vercel Serverless Function at /api/contact.
 *
 * It receives { name, email, message, company } as JSON from the form on the home page
 * and emails it to Aryan through Resend (https://resend.com). No npm packages are needed:
 * it calls the Resend REST API with the built-in fetch (Node 18+).
 *
 * Environment variables (set them in Vercel → Project → Settings → Environment Variables):
 *   RESEND_API_KEY  (required) – your Resend API key, starts with "re_"
 *   CONTACT_FROM    (optional) – the sender, e.g. "Portfolio <hello@yourdomain.com>".
 *                                Defaults to Resend's test sender "onboarding@resend.dev", which can
 *                                only deliver to the email address your Resend account was created with.
 *   CONTACT_TO      (optional) – where messages go. Defaults to aryan2004bhopal@gmail.com.
 */

const TO = process.env.CONTACT_TO || 'aryan2004bhopal@gmail.com';
const FROM = process.env.CONTACT_FROM || 'Portfolio Contact <onboarding@resend.dev>';

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  // Vercel parses JSON bodies automatically; fall back to manual parsing just in case.
  let body = req.body || {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim();
  const message = String(body.message || '').trim();
  const honeypot = String(body.company || '').trim();

  // Honeypot: real visitors never see this field. If it is filled in, a bot sent the form.
  // Pretend it worked so the bot moves on, but don't send anything.
  if (honeypot) return res.status(200).json({ ok: true });

  // Validate the same rules as the browser does (never trust the client).
  const errors = [];
  if (name.length < 2 || name.length > 100) errors.push('name');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) errors.push('email');
  if (message.length < 10 || message.length > 5000) errors.push('message');
  if (errors.length) return res.status(400).json({ ok: false, error: `Invalid ${errors.join(', ')}` });

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('RESEND_API_KEY is not set');
    return res.status(500).json({ ok: false, error: 'Email is not configured' });
  }

  const subject = `Portfolio message from ${name}`.replace(/[\r\n]+/g, ' ').slice(0, 150);
  const text = `Name: ${name}\nEmail: ${email}\n\n${message}`;
  const html = `
    <div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#111">
      <h2 style="margin:0 0 12px">New message from your portfolio</h2>
      <p style="margin:0"><b>Name:</b> ${escapeHtml(name)}</p>
      <p style="margin:0 0 16px"><b>Email:</b> <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></p>
      <div style="white-space:pre-wrap;padding:14px 16px;background:#f5f5f5;border-radius:8px">${escapeHtml(message)}</div>
      <p style="color:#777;font-size:12px;margin-top:16px">Reply to this email to answer ${escapeHtml(name)} directly.</p>
    </div>`;

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to: [TO], reply_to: email, subject, text, html })
    });

    if (!r.ok) {
      const detail = await r.text();
      console.error('Resend error', r.status, detail);
      return res.status(502).json({ ok: false, error: 'Could not send the email' });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Contact form failed', err);
    return res.status(500).json({ ok: false, error: 'Could not send the email' });
  }
};
