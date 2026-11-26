import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import handler, { validateEnquiry, sendEnquiry } from './contact.js';

const valid = { name: 'Test Visitor', email: 'visitor@example.com', phone: '+254700000000', comments: 'Test enquiry', newsletter: true };
const config = { SMTP_HOST: 'smtp.example.com', SMTP_USER: 'info@spadesatlas.com', SMTP_PASSWORD: 'test-only' };

test('validates required fields, length limits, email and header injection', () => {
  assert.equal(validateEnquiry(valid).newsletter, true);
  for (const changed of [{ email: 'invalid' }, { name: 'Bad\r\nBcc: other@example.com' }, { comments: '' }, { comments: 'x'.repeat(5001) }, { phone: [] }]) {
    assert.equal(validateEnquiry({ ...valid, ...changed }), null);
  }
});

test('only reports success after SMTP accepts the fixed destination', async () => {
  let closed = false;
  const result = await sendEnquiry({ ...valid, to: 'attacker@example.com' }, config, options => {
    assert.equal(options.secure, true);
    return {
      async sendMail(mail) {
        assert.equal(mail.to, 'info@spadesatlas.com');
        assert.equal(mail.replyTo, valid.email);
        assert.match(mail.text, /Test enquiry/);
        return { accepted: ['info@spadesatlas.com'] };
      }, close() { closed = true; },
    };
  });
  assert.equal(result.status, 200);
  assert.equal(closed, true);
});

test('missing configuration, rejected recipients and SMTP failure never report success', async () => {
  assert.equal((await sendEnquiry(valid, {})).status, 503);
  for (const sendMail of [async () => ({ accepted: [] }), async () => { throw new Error('secret SMTP details'); }]) {
    const result = await sendEnquiry(valid, config, () => ({ sendMail, close() {} }));
    assert.equal(result.status, 502);
    assert.doesNotMatch(JSON.stringify(result.body), /secret/);
  }
});

test('HTTP endpoint rejects malformed, oversized, cross-origin and honeypot requests', async t => {
  const server = createServer(handler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await fetch(base)).status, 405);
  const post = (body, headers = {}) => fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body });
  assert.equal((await post('{')).status, 400);
  assert.equal((await post(JSON.stringify(valid), { Origin: 'https://other.example.com' })).status, 403);
  assert.equal((await post(JSON.stringify({ ...valid, website: 'spam' }))).status, 400);
  assert.equal((await post('x'.repeat(17000))).status, 413);
});
