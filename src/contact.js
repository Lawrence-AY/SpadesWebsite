import nodemailer from 'nodemailer';

const recipient = 'info@spadesatlas.com';
const limits = new Map();
const failure = 'Your enquiry could not be sent. Please try again or email info@spadesatlas.com.';

export async function sendEnquiry(data, env = process.env, createTransport = nodemailer.createTransport) {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASSWORD) {
    return { status: 503, body: { error: failure } };
  }
  const port = Number(env.SMTP_PORT || 465);
  const transport = createTransport({
    host: env.SMTP_HOST, port, secure: port === 465, requireTLS: port !== 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
  });
  try {
    const result = await transport.sendMail({
      from: env.SMTP_FROM || env.SMTP_USER,
      to: recipient,
      replyTo: data.email,
      subject: `Website enquiry: ${data.name}`,
      text: [`Name: ${data.name}`, `Email: ${data.email}`, `Phone: ${data.phone}`,
        `Area of support: ${data.service || 'Not specified'}`,
        `Updates requested: ${data.newsletter ? 'Yes' : 'No'}`, '', 'Project details:', data.comments].join('\n'),
      disableFileAccess: true, disableUrlAccess: true,
    });
    if (!result.accepted?.some(address => address.toLowerCase() === recipient)) throw new Error('Recipient rejected');
    return { status: 200, body: { message: 'Thank you. Your enquiry has been sent to Spades Atlas. Our team will follow up using your contact details.' } };
  } catch {
    return { status: 502, body: { error: failure } };
  } finally {
    transport.close();
  }
}

export function validateEnquiry(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const fields = { name: 120, email: 254, phone: 40, service: 150, comments: 5000, website: 200 };
  const clean = {};
  for (const [key, max] of Object.entries(fields)) {
    if (data[key] !== undefined && typeof data[key] !== 'string') return null;
    clean[key] = (data[key] || '').trim();
    if (clean[key].length > max || (key !== 'comments' && /[\r\n\x00]/.test(clean[key]))) return null;
  }
  if (!clean.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email) || !/^[+()\d\s.\-]{6,40}$/.test(clean.phone) || !clean.comments) return null;
  clean.newsletter = data.newsletter === true;
  return clean;
}

export default async function contactHandler(req, res) {
  const reply = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...(status === 405 ? { Allow: 'POST' } : {}) });
    res.end(JSON.stringify(body));
  };
  if (req.method !== 'POST') return reply(405, { error: 'Use POST to submit an enquiry.' });
  if (!req.headers['content-type']?.startsWith('application/json')) return reply(415, { error: 'Expected JSON.' });
  if (req.headers.origin) {
    try {
      const expectedHost = process.env.SITE_URL ? new URL(process.env.SITE_URL).host : req.headers.host;
      if (new URL(req.headers.origin).host !== expectedHost) return reply(403, { error: 'Please submit from our website.' });
    } catch { return reply(403, { error: 'Invalid origin.' }); }
  }
  let raw;
  try {
    if (req.body !== undefined) raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    else {
      const chunks = []; let size = 0;
      for await (const chunk of req) {
        size += Buffer.byteLength(chunk);
        if (size > 16384) return reply(413, { error: 'Please shorten your enquiry.' });
        chunks.push(Buffer.from(chunk));
      }
      raw = Buffer.concat(chunks).toString('utf8');
    }
    if (Buffer.byteLength(raw) > 16384) return reply(413, { error: 'Please shorten your enquiry.' });
    raw = JSON.parse(raw);
  } catch { return reply(400, { error: 'Invalid enquiry. Please check the form.' }); }
  const data = validateEnquiry(raw);
  if (!data || data.website) return reply(400, { error: 'Please check your name, email, phone and project details.' });
  // Best-effort per-instance abuse protection. Use host-level rate limits for distributed deployments.
  const now = Date.now();
  for (const [key, entry] of limits) if (entry.until <= now) limits.delete(key);
  const ip = process.env.VERCEL ? req.headers['x-forwarded-for']?.split(',')[0]?.trim() : req.socket?.remoteAddress;
  const key = ip || 'unknown';
  const entry = limits.get(key) || { count: 0, until: now + 600000 };
  if (entry.count >= 5) return reply(429, { error: 'Please wait a few minutes before sending another enquiry.' });
  entry.count++; limits.set(key, entry);
  const result = await sendEnquiry(data);
  reply(result.status, result.body);
}
