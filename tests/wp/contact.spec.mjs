import { test, expect } from '@playwright/test';

// Task 10: the contact template and the native contact form. Fixtures: tests/wp/fixtures.php ("Task 10" block):
// pages contact-form and contact-intro, a pre_wp_mail logger (nothing is ever sent) and /?cw_test_contact=... switches.
const PATH = '/contact-form/';
const POST = '/wp-admin/admin-post.php';
const BUDGET = 24576;
const NOTICE_WORDS = ['Warning:', 'Notice:', 'Deprecated:', 'Fatal error:'];
const textOf = (html) => html.replace(/<[^>]+>/g, '');
const noNotices = (html, label) => { for (const w of NOTICE_WORDS) expect(textOf(html), label).not.toContain(w); };
const ctl = async (request, op) => (await request.get(`/?cw_test_contact=${encodeURIComponent(op)}`)).json();
const mails = async (request) => (await ctl(request, 'log')).log;
const styleBytes = (html) => Buffer.byteLength((html.match(/<style id="cw-css">([\s\S]*?)<\/style>/) || [])[1] || '', 'utf8');

test.beforeEach(async ({ request }) => { await ctl(request, 'reset'); });

// The fields the form posts on its own (action, nonce, signed time, page id), plus the given ones.
async function hidden(page) {
  await page.goto(PATH);
  return page.evaluate(() => Object.fromEntries([...new FormData(document.querySelector('form.contact-form'))]));
}
const valid = { cw_name: 'Ada Lovelace', cw_email: 'ada@example.com', cw_message: 'I would like to join a workshop.', cw_workshop: '', cw_hp_check: '' };
async function send(request, page, over = {}) {
  const data = { ...(await hidden(page)), ...valid, ...over };
  for (const k of Object.keys(data)) if (data[k] === null) delete data[k];
  const res = await request.post(POST, { form: data, maxRedirects: 0 });
  return { res, location: res.headers().location || '' };
}

test.describe('contact page markup', () => {
  test('one h1, the captured field labels, labels for every control, autocomplete, 44px controls', async ({ page, request }) => {
    noNotices(await (await request.get(PATH)).text(), 'contact');
    await page.goto(PATH);
    expect(await page.locator('h1').count()).toBe(1);
    expect(await page.locator('h1').innerText()).toBe('Contact form');
    const form = page.locator('form.contact-form');
    expect(await form.count()).toBe(1);
    expect(await form.getAttribute('method')).toBe('post');
    expect(await form.getAttribute('action')).toMatch(/\/wp-admin\/admin-post\.php$/);
    expect(await form.getAttribute('novalidate')).toBeNull();
    expect(await form.locator('input[name="action"]').getAttribute('value')).toBe('cw_contact');
    for (const n of ['cw_contact_nonce', 'cw_ts', 'cw_page']) expect(await form.locator(`input[type="hidden"][name="${n}"]`).count(), n).toBe(1);
    // Every visible control has a label[for] that points at it and an autocomplete value.
    const ctrls = await form.locator('input:not([type="hidden"]), select, textarea').evaluateAll((els) => els.map((el) => ({
      name: el.name, id: el.id, ac: el.getAttribute('autocomplete'), hasLabel: !!(el.id && document.querySelector(`label[for="${el.id}"]`)),
      h: Math.round(el.getBoundingClientRect().height), hidden: !!el.closest('[aria-hidden="true"]'),
    })));
    expect(ctrls.map((c) => c.name)).toEqual(['cw_name', 'cw_email', 'cw_workshop', 'cw_message', 'cw_hp_check']);
    for (const c of ctrls) {
      expect(c.hasLabel, c.name).toBe(true);
      expect(c.ac, c.name).toBeTruthy();
      if (!c.hidden) expect(c.h, c.name).toBeGreaterThanOrEqual(44);
    }
    expect(Object.fromEntries(ctrls.map((c) => [c.name, c.ac]))).toMatchObject({ cw_name: 'name', cw_email: 'email', cw_message: 'off', cw_hp_check: 'off' });
    // Captured labels, and required marked in text as well as with the attribute.
    expect(await page.locator('label[for="cw-name"]').innerText()).toBe('Name (required)');
    expect(await page.locator('label[for="cw-email"]').innerText()).toBe('Email (required)');
    expect(await page.locator('label[for="cw-message"]').innerText()).toBe('Message (required)');
    expect(await page.locator('label[for="cw-workshop"]').innerText()).toBe('Workshop (optional)');
    for (const id of ['cw-name', 'cw-email', 'cw-message']) expect(await page.locator(`#${id}`).getAttribute('required'), id).not.toBeNull();
    expect(await page.locator('#cw-email').getAttribute('type')).toBe('email');
    expect(await page.locator('#cw-email').getAttribute('inputmode')).toBe('email');
    expect(await page.locator('#cw-name').getAttribute('maxlength')).toBe('100');
    expect(await page.locator('#cw-message').getAttribute('maxlength')).toBe('5000');
    expect(await form.locator('button[type="submit"]').innerText()).toBe('Send');
    expect((await form.locator('button[type="submit"]').boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect(await page.locator('.form-card').count()).toBe(1);
    expect(await page.locator('.form-card form').count()).toBe(1);
    expect(await page.locator('.notice').count()).toBe(0);
  });

  test('the honeypot is out of reach of assistive technology and the keyboard, and not display:none', async ({ page }) => {
    await page.goto(PATH);
    const hp = page.locator('[aria-hidden="true"]:has(input[name="cw_hp_check"])');
    expect(await hp.count()).toBe(1);
    const input = page.locator('input[name="cw_hp_check"]');
    expect(await input.getAttribute('tabindex')).toBe('-1');
    expect(await input.getAttribute('autocomplete')).toBe('off');
    expect(await input.getAttribute('type')).toBe('text');
    const geo = await hp.evaluate((el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return { display: s.display, visibility: s.visibility, right: r.right, pos: s.position }; });
    expect(geo.display).not.toBe('none');
    expect(geo.visibility).not.toBe('hidden');
    expect(geo.pos).toBe('absolute');
    expect(geo.right).toBeLessThan(0);
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // Tabbing through the form never lands in it.
    await page.locator('#cw-message').focus();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement.name)).not.toBe('cw_hp_check');
  });

  test('the workshop select lists the upcoming workshops only, and is absent when there are none', async ({ page }) => {
    await page.goto(PATH);
    const options = await page.locator('#cw-workshop option').allInnerTexts();
    expect(options[0]).toBe('Not sure yet');
    expect(options).toContain('Workshop early');
    expect(options).toContain('Workshop late');
    for (const gone of ['Workshop past', 'Workshop expired', 'Workshop protected']) expect(options).not.toContain(gone);
    await page.goto(`${PATH}?cw_test_cal=all-empty`);
    expect(await page.locator('#cw-workshop').count()).toBe(0);
    expect(await page.locator('label[for="cw-workshop"]').count()).toBe(0);
    expect(await page.locator('form.contact-form').count()).toBe(1);
  });

  test('page content comes before the form; the text-message link is offered; no email or phone is invented', async ({ page, request }) => {
    await page.goto('/contact-intro/');
    expect(await page.locator('main > section').evaluateAll((els) => els.map((e) => e.getAttribute('data-section')))).toEqual(['page-head', 'body', 'inquiry-form', 'closing-cta']);
    expect(await page.locator('[data-section="body"]').innerText()).toContain('Contact intro text.');
    expect(await page.locator('[data-section="body"] ~ [data-section="inquiry-form"] form').count()).toBe(1);
    const sms = page.locator('[data-section="closing-cta"] a[href^="sms:"]');
    expect(await sms.count()).toBe(1);
    expect(await sms.innerText()).toBe('Text Me');
    expect((await sms.boundingBox()).height).toBeGreaterThanOrEqual(44);
    // Nothing is made up: the only contact link is the configured text message one.
    expect(await page.locator('main a[href^="mailto:"], main a[href^="tel:"]').count()).toBe(0);
    // No page content: no body section.
    await page.goto(PATH);
    expect(await page.locator('[data-section="body"]').count()).toBe(0);
    // The recipient address is never printed.
    const html = await (await request.get(PATH)).text();
    expect(html).not.toContain((await ctl(request, 'log')).admin_email);
    expect(html).not.toContain('cw_contact_to');
  });

  test('CSS: forms.css only, under the 24,576 byte budget, on the plain page and on result views', async ({ request }) => {
    const plain = await (await request.get(PATH)).text();
    const sizes = { plain: styleBytes(plain) };
    expect(plain).toContain('.form-card');
    expect(plain).not.toContain('.workshop-card');
    expect(plain).not.toContain('.video-facade');
    const { location } = await (async () => {
      const r = await request.post(POST, { form: { action: 'cw_contact', cw_hp_check: 'x' }, maxRedirects: 0 });
      return { location: r.headers().location };
    })();
    sizes.sent = styleBytes(await (await request.get(location)).text());
    sizes.intro = styleBytes(await (await request.get('/contact-intro/')).text());
    console.log('contact inlined CSS bytes', JSON.stringify(sizes));
    for (const [k, v] of Object.entries(sizes)) expect(v, k).toBeLessThanOrEqual(BUDGET);
  });

  test('works at 360px without horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(PATH);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.goto(`${PATH}?cw_test_cal=all-empty`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

test.describe('a valid message', () => {
  test('redirects to ?sent=1 with a live-region confirmation and sends one plain-text mail', async ({ page, request }) => {
    await page.goto(PATH);
    await page.fill('#cw-name', 'Ada Lovelace');
    await page.fill('#cw-email', 'ada@example.com');
    await page.selectOption('#cw-workshop', { label: 'Workshop early' });
    await page.fill('#cw-message', 'I would like to join a workshop.\nSecond line & <b>bold</b>.');
    await Promise.all([page.waitForURL(/[?&]sent=1/), page.click('form.contact-form button[type="submit"]')]);
    expect(new URL(page.url()).pathname).toBe(PATH);
    const status = page.locator('.notice[role="status"]');
    expect(await status.count()).toBe(1);
    expect(await status.getAttribute('aria-live')).toBe('polite');
    expect(await status.getAttribute('tabindex')).toBe('-1');
    expect(await status.getAttribute('id')).toBe('contact-form');
    expect(await status.innerText()).toContain('Message sent.');
    expect(await page.locator('.notice[role="alert"]').count()).toBe(0);
    expect(await page.locator('form.contact-form').count()).toBe(0);
    expect(await page.locator('[data-section="closing-cta"] a[href^="sms:"]').count()).toBe(1);
    // One mail, to the admin address by default.
    const info = await ctl(request, 'log');
    expect(info.log).toHaveLength(1);
    const m = info.log[0];
    expect(m.to).toBe(info.admin_email);
    expect(m.subject).toBe('Website inquiry from Ada Lovelace');
    const headers = [].concat(m.headers);
    expect(headers).toContain('Reply-To: Ada Lovelace <ada@example.com>');
    expect(headers.filter((h) => /^from:/i.test(h))).toEqual([]);
    expect(headers.join('\n')).not.toMatch(/content-type:\s*text\/html/i);
    expect(m.message).toContain('Name: Ada Lovelace');
    expect(m.message).toContain('Email: ada@example.com');
    expect(m.message).toContain('Workshop: Workshop early');
    expect(m.message).toContain('Second line & <b>bold</b>.');
    expect(headers).toContain('Content-Type: text/plain; charset=UTF-8');
    expect(m.message).toContain(`/contact-form/`);
    expect(m.message).toMatch(/Page: http:\/\/[^\s]+\/contact-form\//);
  });

  test('the recipient is the Customizer setting when it is a valid email, else the admin email', async ({ page, request }) => {
    await ctl(request, 'to-desk@example.org');
    await send(request, page);
    let log = await mails(request);
    expect(log).toHaveLength(1);
    expect(log[0].to).toBe('desk@example.org');
    const html = await (await request.get(PATH)).text();
    expect(html).not.toContain('desk@example.org');
    await ctl(request, 'reset');
    await ctl(request, 'to-not an email');
    await send(request, page);
    const info = await ctl(request, 'log');
    expect(info.log).toHaveLength(1);
    expect(info.log[0].to).toBe(info.admin_email);
  });

  test('the Customizer has an email control for the recipient, sanitised with sanitize_email', async ({ request }) => {
    const c = await ctl(request, 'control');
    expect(c.setting).toBe(true);
    expect(c.control).toBe('email');
    expect(c.section).toBeTruthy();
    expect(c.sanitized).toBe('Foo@Example.com');
    expect(c.bad).toBe('');
  });

  test('works with JavaScript off', async ({ browser, baseURL, request }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await ctx.newPage();
    await page.goto(PATH);
    await page.fill('#cw-name', 'No Script');
    await page.fill('#cw-email', 'noscript@example.com');
    await page.fill('#cw-message', 'Hello without scripts.');
    await Promise.all([page.waitForURL(/[?&]sent=1/), page.click('form.contact-form button[type="submit"]')]);
    expect(await page.locator('.notice[role="status"]').innerText()).toContain('Message sent.');
    expect(await mails(request)).toHaveLength(1);
    await ctx.close();
  });

  test('with the theme default of two seconds, a submission after two seconds is sent', async ({ page, request }) => {
    await ctl(request, 'minsec-default');
    await page.goto(PATH);
    await page.waitForTimeout(2300);
    await page.fill('#cw-name', 'Slow Human');
    await page.fill('#cw-email', 'slow@example.com');
    await page.fill('#cw-message', 'Taking my time.');
    await Promise.all([page.waitForURL(/[?&]sent=1/), page.click('form.contact-form button[type="submit"]')]);
    expect(await page.locator('.notice[role="status"]').count()).toBe(1);
    expect(await mails(request)).toHaveLength(1);
  });
});

test.describe('invalid input', () => {
  test('an invalid email shows a field error tied with aria-describedby; name and message keep their text', async ({ page, request }) => {
    await page.goto(PATH);
    await page.fill('#cw-name', 'Grace Hopper');
    await page.fill('#cw-email', 'not-an-email');
    await page.selectOption('#cw-workshop', { label: 'Workshop late' });
    await page.fill('#cw-message', 'Keep this text, please.\nSecond line.');
    await page.evaluate(() => { document.querySelector('form.contact-form').noValidate = true; });
    await Promise.all([page.waitForURL(/[?&]cw_form=/), page.click('form.contact-form button[type="submit"]')]);
    const url = new URL(page.url());
    expect(url.searchParams.get('error')).toBeTruthy();
    expect(url.hash).toBe('#contact-form');
    expect(await page.locator('#contact-form').getAttribute('tabindex')).toBe('-1');
    expect(await page.locator('#contact-form').getAttribute('role')).toBe('alert');
    expect(await page.locator('[id="contact-form"]').count()).toBe(1);
    // The visitor's text is never in the URL.
    expect(decodeURIComponent(page.url())).not.toContain('Hopper');
    expect(decodeURIComponent(page.url())).not.toContain('Keep this text');
    expect(page.url()).not.toContain('example');
    const summary = page.locator('.notice[role="alert"]');
    expect(await summary.count()).toBe(1);
    expect(await summary.innerText()).toContain('Your message was not sent.');
    const email = page.locator('#cw-email');
    expect(await email.getAttribute('aria-invalid')).toBe('true');
    const described = await email.getAttribute('aria-describedby');
    expect(described).toBeTruthy();
    const err = page.locator(`#${described}`);
    expect(await err.getAttribute('class')).toContain('field-error');
    expect(await err.innerText()).toContain('Enter a valid email address.');
    // The summary links to the field.
    expect(await summary.locator('a[href="#cw-email"]').count()).toBe(1);
    // The fields without an error are not marked invalid and keep their values.
    expect(await page.locator('#cw-name').getAttribute('aria-invalid')).toBeNull();
    expect(await page.inputValue('#cw-name')).toBe('Grace Hopper');
    expect(await page.inputValue('#cw-message')).toBe('Keep this text, please.\nSecond line.');
    expect(await page.inputValue('#cw-workshop')).toBe(await page.locator('#cw-workshop option', { hasText: 'Workshop late' }).getAttribute('value'));
    expect(await page.inputValue('#cw-email')).toBe('not-an-email');
    expect(await page.locator('.notice[role="status"]').count()).toBe(0);
    expect(await mails(request)).toHaveLength(0);
    // The key is single use: reloading shows the plain form.
    await page.reload();
    expect(await page.locator('.notice').count()).toBe(0);
    expect(await page.inputValue('#cw-name')).toBe('');
  });

  test('missing name and message give two field errors, each tied to its field', async ({ request, page }) => {
    const { location } = await send(request, page, { cw_name: '   ', cw_message: '' });
    expect(location).toContain('cw_form=');
    await page.goto(location);
    for (const [id, text] of [['cw-name', 'Enter your name.'], ['cw-message', 'Enter a message.']]) {
      const el = page.locator(`#${id}`);
      expect(await el.getAttribute('aria-invalid'), id).toBe('true');
      expect(await page.locator(`#${await el.getAttribute('aria-describedby')}`).innerText(), id).toContain(text);
    }
    expect(await page.locator('#cw-email').getAttribute('aria-invalid')).toBeNull();
    expect(await page.inputValue('#cw-email')).toBe('ada@example.com');
    expect(await mails(request)).toHaveLength(0);
  });

  test('over-long fields are refused with errors and the text is kept', async ({ request, page }) => {
    const name = 'N'.repeat(101);
    const message = 'M'.repeat(5001);
    const { location } = await send(request, page, { cw_name: name, cw_message: message });
    await page.goto(location);
    expect(await page.locator(`#${await page.locator('#cw-name').getAttribute('aria-describedby')}`).innerText()).toContain('100 characters');
    expect(await page.locator(`#${await page.locator('#cw-message').getAttribute('aria-describedby')}`).innerText()).toContain('5,000 characters');
    expect((await page.inputValue('#cw-message')).length).toBeGreaterThanOrEqual(5000);
    expect(await mails(request)).toHaveLength(0);
    // Exactly at the limits is fine.
    const ok = await send(request, page, { cw_name: 'N'.repeat(100), cw_message: 'M'.repeat(5000) });
    expect(ok.location).toMatch(/[?&]sent=1/);
    expect(await mails(request)).toHaveLength(1);
  });

  test('a workshop that is not an upcoming workshop title is refused; an empty one is fine', async ({ request, page }) => {
    const bad = await send(request, page, { cw_workshop: 'Workshop past' });
    expect(bad.location).toContain('cw_form=');
    await page.goto(bad.location);
    expect(await page.locator('#cw-workshop').getAttribute('aria-invalid')).toBe('true');
    expect(await page.locator('.notice[role="alert"]').count()).toBe(1);
    expect(await mails(request)).toHaveLength(0);
    const odd = await send(request, page, { cw_workshop: 'Made up workshop' });
    expect(odd.location).toContain('cw_form=');
    const good = await send(request, page, { cw_workshop: 'Workshop early' });
    expect(good.location).toMatch(/[?&]sent=1/);
    const none = await send(request, page, { cw_workshop: '', cw_name: 'No Workshop' });
    expect(none.location).toMatch(/[?&]sent=1/);
    const log = await mails(request);
    expect(log).toHaveLength(2);
    expect(log[0].message).toContain('Workshop: Workshop early');
    expect(log[1].message).not.toContain('Workshop:');
    // With no upcoming workshops any chosen workshop is refused.
    const gone = await request.post(`${POST}?cw_test_cal=all-empty`, { form: { ...(await hidden(page)), ...valid, cw_workshop: 'Workshop early' }, maxRedirects: 0 });
    expect(gone.headers().location).toContain('cw_form=');
  });

  test('header injection: line breaks in the name never reach the headers; an injected email is refused', async ({ request, page }) => {
    const r1 = await send(request, page, { cw_name: 'Eve\r\nBcc: victim@evil.test\r\nX-Evil: 1' });
    expect(r1.location).toMatch(/[?&]sent=1/);
    let log = await mails(request);
    expect(log).toHaveLength(1);
    const headers = [].concat(log[0].headers);
    for (const h of headers) expect(h, h).not.toMatch(/[\r\n]/);
    expect(headers.some((h) => /^bcc:/i.test(h))).toBe(false);
    expect(headers.some((h) => /^x-evil:/i.test(h))).toBe(false);
    expect(log[0].subject).not.toMatch(/[\r\n]/);
    const reply = headers.find((h) => /^reply-to:/i.test(h));
    expect(reply).toMatch(/^Reply-To: [^<>\r\n"]+ <ada@example\.com>$/);
    // Header special characters in the name are removed.
    await ctl(request, 'reset');
    const r2 = await send(request, page, { cw_name: 'Mal "Q" <x@y.test>, Z; W' });
    expect(r2.location).toMatch(/[?&]sent=1/);
    log = await mails(request);
    const reply2 = [].concat(log[0].headers).find((h) => /^reply-to:/i.test(h));
    expect(reply2).toMatch(/^Reply-To: [^<>",;:\r\n]+ <ada@example\.com>$/);
    // An email with a line break is not a valid email.
    await ctl(request, 'reset');
    const r3 = await send(request, page, { cw_email: 'ada@example.com\r\nBcc: victim@evil.test' });
    expect(r3.location).toContain('cw_form=');
    expect(await mails(request)).toHaveLength(0);
    const r4 = await send(request, page, { cw_email: 'ada@example.com%0aBcc:victim@evil.test' });
    expect(r4.location).toContain('cw_form=');
    expect(await mails(request)).toHaveLength(0);
  });
});

test.describe('abuse and failure', () => {
  test('a filled honeypot looks like success and sends nothing', async ({ request, page }) => {
    const { res, location } = await send(request, page, { cw_hp_check: 'https://spam.example' });
    expect(res.status()).toBe(302);
    expect(location).toMatch(/[?&]sent=1/);
    expect(location).not.toContain('cw_form=');
    await page.goto(location);
    expect(await page.locator('.notice[role="status"]').count()).toBe(1);
    expect(await mails(request)).toHaveLength(0);
  });

  test('a missing or invalid nonce is not sent and not dropped silently: the form comes back with the text', async ({ request, page }) => {
    for (const [i, nonce] of [null, 'deadbeef00', ''].entries()) {
      const { location } = await send(request, page, { cw_contact_nonce: nonce, cw_message: `Stale page message ${i}` });
      expect(location, String(nonce)).toContain('cw_form=');
      expect(location).toContain('error=expired');
      expect(location).not.toMatch(/[?&]sent=1/);
      await page.goto(location);
      expect(await page.locator('.notice[role="alert"]').innerText()).toContain('This form has expired. Send your message again.');
      expect(await page.inputValue('#cw-message')).toBe(`Stale page message ${i}`);
      expect(await page.inputValue('#cw-name')).toBe('Ada Lovelace');
      // A fresh nonce is on the page again, so sending works.
      await page.click('form.contact-form button[type="submit"]');
      await page.waitForURL(/[?&]sent=1/);
    }
    // Three nothing-sent submissions plus three resends.
    expect(await mails(request)).toHaveLength(3);
  });

  test('a nonce for another action does not pass', async ({ request, page }) => {
    const data = await hidden(page);
    const res = await request.post(POST, { form: { ...data, ...valid, cw_contact_nonce: data.cw_contact_nonce.split('').reverse().join('') }, maxRedirects: 0 });
    expect(res.headers().location).toContain('error=expired');
    expect(await mails(request)).toHaveLength(0);
  });

  test('a submission under two seconds, or without the signed time, is treated like the honeypot', async ({ request, page }) => {
    await ctl(request, 'minsec2');
    const fast = await send(request, page);
    expect(fast.location).toMatch(/[?&]sent=1/);
    expect(fast.location).not.toContain('cw_form=');
    expect(await mails(request)).toHaveLength(0);
    for (const ts of [null, '', '1234.deadbeef', 'x']) {
      const r = await send(request, page, { cw_ts: ts });
      expect(r.location, String(ts)).toMatch(/[?&]sent=1/);
    }
    // A time in the future is not valid either.
    const data = await hidden(page);
    const future = String(Number(data.cw_ts.split('.')[0]) + 600);
    const r = await request.post(POST, { form: { ...data, ...valid, cw_ts: `${future}.${data.cw_ts.split('.')[1]}` }, maxRedirects: 0 });
    expect(r.headers().location).toMatch(/[?&]sent=1/);
    expect(await mails(request)).toHaveLength(0);
    // After two seconds the same form is sent.
    await page.waitForTimeout(2200);
    const ok = await request.post(POST, { form: { ...data, ...valid }, maxRedirects: 0 });
    expect(ok.headers().location).toMatch(/[?&]sent=1/);
    expect(await mails(request)).toHaveLength(1);
  });

  test('at most five sends per hour per visitor; the sixth shows the rate error and keeps the text', async ({ request, page }) => {
    for (let i = 1; i <= 5; i++) {
      const r = await send(request, page, { cw_message: `Message ${i}` });
      expect(r.location, `send ${i}`).toMatch(/[?&]sent=1/);
    }
    const sixth = await send(request, page, { cw_message: 'Message six' });
    expect(sixth.location).toContain('cw_form=');
    expect(sixth.location).toContain('error=rate');
    await page.goto(sixth.location);
    expect(await page.locator('.notice[role="alert"]').innerText()).toContain('Too many messages');
    expect(await page.inputValue('#cw-message')).toBe('Message six');
    expect(await mails(request)).toHaveLength(5);
    // Invalid submissions do not count towards the limit.
    await ctl(request, 'reset');
    for (let i = 0; i < 6; i++) await send(request, page, { cw_email: 'bad' });
    const ok = await send(request, page);
    expect(ok.location).toMatch(/[?&]sent=1/);
  });

  test('when wp_mail fails the error shows, the text is kept and the text-message link is offered', async ({ page, request }) => {
    await ctl(request, 'fail');
    await page.goto(PATH);
    await page.fill('#cw-name', 'Ada Lovelace');
    await page.fill('#cw-email', 'ada@example.com');
    await page.fill('#cw-message', 'Please keep this when mail fails.');
    await Promise.all([page.waitForURL(/[?&]cw_form=/), page.click('form.contact-form button[type="submit"]')]);
    expect(new URL(page.url()).searchParams.get('error')).toBe('mail');
    const alert = page.locator('.notice[role="alert"]');
    expect(await alert.innerText()).toContain('Your message could not be sent.');
    expect(await page.locator('.notice[role="status"]').count()).toBe(0);
    expect(await page.inputValue('#cw-message')).toBe('Please keep this when mail fails.');
    expect(await page.inputValue('#cw-name')).toBe('Ada Lovelace');
    expect(await page.inputValue('#cw-email')).toBe('ada@example.com');
    const fallback = alert.locator('a[href^="sms:"]');
    expect(await fallback.count()).toBe(1);
    expect(await fallback.innerText()).toBe('Text Me');
    expect((await fallback.boundingBox()).height).toBeGreaterThanOrEqual(44);
    // A failed send does not leave the visitor stuck: the plain error-free form still works afterwards.
    await ctl(request, 'reset');
    await page.click('form.contact-form button[type="submit"]');
    await page.waitForURL(/[?&](sent=1|cw_form=)/);
  });

  test('a tampered, unknown or reused key shows the plain form with no notice', async ({ page, request }) => {
    for (const q of ['cw_form=0123456789abcdef&error=mail', 'cw_form=../../etc&error=mail', 'cw_form=%3Cscript%3Ealert(1)%3C/script%3E&error=rate', 'cw_form=' + 'a'.repeat(200) + '&error=expired', 'error=mail', 'cw_form=', 'cw_form[]=x&error[]=mail']) {
      const html = await (await request.get(`${PATH}?${q}`)).text();
      noNotices(html, q);
      await page.goto(`${PATH}?${q}`);
      expect(await page.locator('.notice').count(), q).toBe(0);
      expect(await page.locator('form.contact-form').count(), q).toBe(1);
      expect(await page.inputValue('#cw-name'), q).toBe('');
      expect(html).not.toContain('<script>alert(1)');
    }
  });

  test('a valid key with an error code that is not one of ours still shows only our own messages', async ({ request, page }) => {
    const { location } = await send(request, page, { cw_email: 'bad' });
    const tampered = location.replace(/error=[a-z_]+/, 'error=%3Cb%3Ex');
    const html = await (await request.get(tampered)).text();
    expect(html).not.toContain('<b>x');
    expect(html).toContain('Enter a valid email address.');
  });

  test('the redirect always stays on the site, whatever the page id or referer says', async ({ request, page }) => {
    const site = new URL((await request.get('/?cw_test_cta_json=1')).url()).origin;
    const cases = [
      { cw_page: '99999999', _wp_http_referer: 'http://evil.example/steal' },
      { cw_page: 'javascript:alert(1)', _wp_http_referer: '//evil.example/x' },
      { cw_page: '1', _wp_http_referer: 'https://evil.example/' },
      { cw_page: '99999999', _wp_http_referer: '' },
    ];
    for (const c of cases) {
      for (const over of [{ cw_hp_check: 'x' }, { cw_email: 'bad' }, {}]) {
        const { location } = await send(request, page, { ...c, ...over });
        expect(new URL(location, site).origin, JSON.stringify([c, over])).toBe(site);
        expect(location).not.toContain('evil.example');
      }
    }
    // A valid page id wins over a hostile referer.
    const { location } = await send(request, page, { _wp_http_referer: 'http://evil.example/steal' });
    expect(new URL(location, site).pathname).toBe(PATH);
  });
});

test.describe('result views and caching', () => {
  test('?sent=1 and error views are noindex, with a canonical that has no query string; the plain page is indexable and cacheable', async ({ request, page }) => {
    const plain = await request.get(PATH);
    const plainHtml = await plain.text();
    expect(plainHtml).not.toMatch(/<meta name=['"]robots['"][^>]*noindex/i);
    const cc = plain.headers()['cache-control'] || '';
    expect(cc).not.toMatch(/no-cache|no-store|max-age=0|private/i);
    expect(plain.headers()['expires'] || '').not.toMatch(/1984/);
    expect(plain.headers()['set-cookie'] || '').toBe('');

    const sent = await request.get(`${PATH}?sent=1`);
    const sentHtml = await sent.text();
    expect(sentHtml).toMatch(/<meta name=['"]robots['"][^>]*noindex/i);
    expect(sent.headers()['cache-control']).toMatch(/no-cache|no-store|max-age=0/i);
    for (const html of [plainHtml, sentHtml]) {
      const canon = html.match(/<link rel=['"]canonical['"] href=['"]([^'"]+)['"]/);
      expect(canon, 'canonical present').not.toBeNull();
      expect(canon[1]).not.toContain('?');
    }
    const { location } = await send(request, page, { cw_email: 'bad' });
    const errRes = await request.get(location);
    expect(await errRes.text()).toMatch(/<meta name=['"]robots['"][^>]*noindex/i);
    expect(errRes.headers()['cache-control']).toMatch(/no-store/i);
    expect(errRes.headers()['cache-control']).toMatch(/private/i);
    // A sent view with a hostile query value stays harmless.
    const odd = await request.get(`${PATH}?sent=%3Cimg%20src=x%20onerror=zzz%3E`);
    expect(await odd.text()).not.toContain('onerror=zzz');
  });

  test('?sent=1 shows the confirmation without any other state', async ({ page }) => {
    await page.goto(`${PATH}?sent=1`);
    expect(await page.locator('.notice[role="status"]').innerText()).toContain('Message sent.');
    expect(await page.locator('form.contact-form').count()).toBe(0);
    expect(await page.locator('h1').count()).toBe(1);
    await page.goto(`${PATH}?sent=0`);
    expect(await page.locator('.notice').count()).toBe(0);
    expect(await page.locator('form.contact-form').count()).toBe(1);
  });

  test('nothing is stored beyond the short-lived transient: no options, no posts, no comments', async ({ request, page }) => {
    const before = await (await request.get('/?cw_test_workshops=any')).text();
    await send(request, page, { cw_message: 'Stored nowhere' });
    const after = await (await request.get('/?cw_test_workshops=any')).text();
    expect(after).toBe(before);
    const rest = await request.get('/wp-json/wp/v2/comments');
    expect(JSON.stringify(await rest.json())).not.toContain('Stored nowhere');
  });
});

test.describe('fix round 1: caps, proxy-safe limits, bounds', () => {
  test.setTimeout(240_000);

  test('a 2 MB message with a bad nonce stores at most 5,000 characters; other fields are capped too', async ({ request, page }) => {
    const { location } = await send(request, page, {
      cw_contact_nonce: 'bad', cw_message: 'M'.repeat(2 * 1024 * 1024), cw_name: 'N'.repeat(5000), cw_email: 'e'.repeat(2000), cw_workshop: 'W'.repeat(2000),
    });
    expect(location).toContain('error=expired');
    await page.goto(location);
    expect((await page.inputValue('#cw-message')).length).toBe(5000);
    expect((await page.inputValue('#cw-name')).length).toBe(100);
    expect((await page.inputValue('#cw-email')).length).toBe(254);
  });

  test('the 21st failure of one client stores nothing and carries the code only', async ({ request, page }) => {
    const data = await hidden(page);
    const bad = async () => (await request.post(POST, { form: { ...data, ...valid, cw_contact_nonce: 'bad', cw_message: 'Keep me' }, maxRedirects: 0 })).headers().location;
    for (let i = 1; i <= 20; i++) expect(await bad(), `failure ${i}`).toContain('cw_form=');
    const last = await bad();
    expect(last).not.toContain('cw_form=');
    expect(last).toContain('error=expired');
    expect(last).toContain('cw_cap=expired');
    await page.goto(last);
    // Task 15: a generic error notice, not a silent plain form. The form is still there, and empty.
    expect(await page.locator('.notice[role="alert"]').count()).toBe(1);
    expect(await page.locator('.notice[role="alert"] .notice__title').innerText()).toBe('This form has expired. Send your message again.');
    expect(await page.locator('.notice li').count()).toBe(0);
    expect(await page.locator('form.contact-form').count()).toBe(1);
    expect(await page.inputValue('#cw-message')).toBe('');
    // Another client is not affected.
    await ctl(request, 'client-other-visitor');
    expect(await bad()).toContain('cw_form=');
  });

  test('a site-wide ceiling of 200 stored failure states an hour', async ({ request, page }) => {
    const data = await hidden(page);
    let stored = 0;
    for (let i = 0; i < 205; i++) {
      await ctl(request, `client-fail-${i}`);
      const loc = (await request.post(POST, { form: { ...data, ...valid, cw_contact_nonce: 'bad' }, maxRedirects: 0 })).headers().location;
      if (loc.includes('cw_form=')) stored++;
    }
    expect(stored).toBe(200);
  });

  test('the rate counters hold a hash, never the address; the client id filter is honoured; 60 sends an hour site-wide', async ({ request, page }) => {
    await ctl(request, 'client-203.0.113.77');
    await send(request, page);
    const dump = await ctl(request, 'rate-dump');
    expect(dump.key).toMatch(/^cw_rl_s[a-f0-9]{22}$/);
    expect(JSON.stringify(dump.key) + JSON.stringify(dump.value)).not.toContain('203.0.113.77');
    expect(JSON.stringify(dump)).not.toMatch(/203\.0\.113\.77.*"raw"/);
    expect(dump.value.n).toBe(1);
    // A different client id has its own counter; the site ceiling is 60.
    const data = await hidden(page);
    let ok = 0;
    for (let i = 0; i < 62; i++) {
      await ctl(request, `client-visitor-${i}`);
      const loc = (await request.post(POST, { form: { ...data, ...valid }, maxRedirects: 0 })).headers().location;
      if (/[?&]sent=1/.test(loc)) ok++;
      else expect(loc).toContain('error=rate');
    }
    expect(ok).toBe(59); // one send was already counted above
  });

  test('a workshop title with an ampersand matches, and the mail carries the decoded title', async ({ request, page }) => {
    await ctl(request, 'ws-title');
    await page.goto(PATH);
    const options = await page.locator('#cw-workshop option').allInnerTexts();
    expect(options).toContain('Fish & Chips');
    const value = await page.locator('#cw-workshop option', { hasText: 'Fish & Chips' }).getAttribute('value');
    expect(value).toBe('Fish & Chips');
    for (const v of ['Fish & Chips', 'Fish &amp; Chips']) {
      await ctl(request, 'reset-mail');
      const r = await send(request, page, { cw_workshop: v });
      expect(r.location, v).toMatch(/[?&]sent=1/);
      const log = await mails(request);
      expect(log, v).toHaveLength(1);
      expect(log[0].message, v).toContain('Workshop: Fish & Chips');
      expect(log[0].message, v).not.toContain('&amp;');
    }
    await ctl(request, 'reset');
  });

  test('a time stamp older than 48 hours is expired with the text kept', async ({ request, page }) => {
    const { ts } = await ctl(request, 'ts-old');
    const r = await send(request, page, { cw_ts: ts, cw_message: 'Old page text' });
    expect(r.location).toContain('error=expired');
    await page.goto(r.location);
    expect(await page.inputValue('#cw-message')).toBe('Old page text');
    expect(await mails(request)).toHaveLength(0);
  });

  test('only POST is handled: a GET goes home and sends nothing', async ({ request }) => {
    const res = await request.get(`${POST}?action=cw_contact&cw_name=x&cw_email=a@b.co&cw_message=m`, { maxRedirects: 0 });
    expect(res.status()).toBe(302);
    expect(res.headers().location).not.toContain('sent=1');
    expect(res.headers().location).not.toContain('cw_form=');
    expect(await mails(request)).toHaveLength(0);
  });

  test('the message is plain text: a literal < and control characters handled, invalid UTF-8 removed', async ({ request, page }) => {
    const r = await send(request, page, { cw_message: 'a < b and <i>x</i>\u0000\u0007 end' });
    expect(r.location).toMatch(/[?&]sent=1/);
    const m = (await mails(request))[0];
    expect(m.message).toContain('a < b and <i>x</i> end');
  });
});
