import { test, expect } from '@playwright/test';

const NOTICE_WORDS = ['Warning:', 'Notice:', 'Deprecated:', 'Fatal error:'];
const textOf = (html) => html.replace(/<[^>]+>/g, '');
const q = (request, params) => request.get('/', { params });
const list = async (request, status) => (await q(request, { cw_test_workshops: status })).json();

test.describe('facts', () => {
  test('a workshop with all facts shows each value and no placeholder', async ({ page }) => {
    await page.goto('/?cw_test_part=facts&slug=ws-late');
    const facts = page.locator('dl.facts');
    expect(await facts.locator('[data-placeholder]').count()).toBe(0);
    const text = await facts.innerText();
    for (const v of ['September 28 – October 5, 2099', 'Test place B', '$6,280 USD', 'Max: 8 students']) expect(text).toContain(v);
    expect(await facts.locator('dt').allInnerTexts()).toEqual(['Dates', 'Place', 'Price', 'Group size']);
    expect(await facts.locator('> div > dt + dd').count()).toBe(4);
  });

  test('a range inside one month prints the month once; other currencies have no symbol', async ({ page }) => {
    await page.goto('/?cw_test_part=facts&slug=ws-early');
    const text = await page.locator('dl.facts').innerText();
    expect(text).toContain('May 10–17, 2099');
    expect(text).toContain('4,200 EUR');
    expect(text).not.toContain('$');
  });

  test('a price with no currency is shown as entered, with no currency invented', async ({ page, request }) => {
    await page.goto('/?cw_test_part=facts&slug=ws-late&cw_test_nocurrency=1');
    const price = await page.locator('dl.facts > div').filter({ hasText: 'Price' }).locator('dd').innerText();
    expect(price.trim()).toBe('6,280');
    const llms = await (await q(request, { cw_test_llmsline: 'ws-late', cw_test_nocurrency: '1' })).text();
    expect(llms).toContain('- Price: 6,280');
    expect(llms).not.toMatch(/USD|EUR|\$/);
  });

  test('a workshop with no facts shows four placeholders, no digits and no PHP notice', async ({ page, request }) => {
    const html = await (await q(request, { cw_test_part: 'facts', slug: 'ws-undated' })).text();
    for (const w of NOTICE_WORDS) expect(textOf(html)).not.toContain(w);
    await page.goto('/?cw_test_part=facts&slug=ws-undated');
    const facts = page.locator('dl.facts');
    expect(await facts.locator('[data-placeholder]').count()).toBe(4);
    expect(await facts.locator('span.ph[data-placeholder="true"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-placeholder-type')))).toEqual(['date', 'place', 'price', 'capacity']);
    expect(await facts.innerText()).not.toMatch(/\d/);
  });

  test('the workshop page itself renders without notices (placeholder template)', async ({ request }) => {
    const res = await request.get('/ws-undated/');
    expect(res.status()).toBe(200);
    for (const w of NOTICE_WORDS) expect(textOf(await res.text())).not.toContain(w);
  });
});

test.describe('queries', () => {
  test('upcoming: start-date order, undated last, past, date-expired and protected left out', async ({ request }) => {
    expect(await list(request, 'upcoming')).toEqual(['ws-full', 'sch-noprice', 'ws-early', 'ws-badend', 'sch-xss', 'ws-late', 'ws-long', 'ws-long-unbroken', 'ws-undated']);
  });
  test('past: status past and date-expired workshops, never a protected one', async ({ request }) => {
    expect(await list(request, 'past')).toEqual(['ws-expired', 'ws-past', 'ws-past-full']);
  });
  test('the list cache follows creates, meta changes, template changes and deletes', async ({ request }) => {
    const r = await (await q(request, { cw_test_cache: '1' })).json();
    expect(r.before).not.toContain('ws-cache-tmp');
    expect(r.created).toContain('ws-cache-tmp');
    expect(r.past_meta[0]).not.toContain('ws-cache-tmp');
    expect(r.past_meta[1]).toContain('ws-cache-tmp');
    expect(r.template_removed).not.toContain('ws-cache-tmp');
    expect(r.deleted).not.toContain('ws-cache-tmp');
    expect(await list(request, 'any')).not.toContain('ws-cache-tmp');
  });
  test('an unknown status gives an empty list', async ({ request }) => {
    expect(await list(request, 'archived')).toEqual([]);
  });
  test('any: everything but protected, by start date, undated last', async ({ request }) => {
    expect(await list(request, 'any')).toEqual(['ws-expired', 'ws-past', 'ws-past-full', 'ws-full', 'sch-noprice', 'ws-early', 'ws-badend', 'sch-xss', 'ws-late', 'ws-long', 'ws-long-unbroken', 'ws-undated']);
  });
});

test.describe('past is derived', () => {
  const past = async (request, slug) => (await (await q(request, { cw_test_past: '1', slug })).text()).trim();
  test('status upcoming with an end date in the past is past', async ({ request }) => {
    expect(await past(request, 'ws-expired')).toBe('1');
  });
  test('status upcoming with no dates is upcoming', async ({ request }) => {
    expect(await past(request, 'ws-undated')).toBe('0');
  });
  test('status past wins over future dates; a future workshop is upcoming', async ({ request }) => {
    expect(await past(request, 'ws-past')).toBe('1');
    expect(await past(request, 'ws-early')).toBe('0');
  });
});

test.describe('card', () => {
  test('a past workshop card has the past label, compact facts and a link', async ({ page }) => {
    await page.goto('/?cw_test_part=card&slug=ws-expired');
    const card = page.locator('li.workshop-card');
    await expect(card.locator('p.label-past')).toHaveText('Past workshop');
    await expect(card).toHaveAttribute('data-status', 'past');
    expect(await page.locator('ul.workshop-list > li.workshop-card').count()).toBe(1);
    expect(await card.locator('dl.facts.facts--compact').count()).toBe(1);
    await expect(card.locator('h3 a')).toHaveAttribute('href', /\/ws-expired\/$/);
  });
  test('an upcoming card has no past label and shows the summary', async ({ page }) => {
    await page.goto('/?cw_test_part=card&slug=ws-early');
    const card = page.locator('li.workshop-card');
    expect(await card.locator('.label-past').count()).toBe(0);
    await expect(card.locator('p.summary')).toHaveText('Early summary.');
  });
  test('a card with no facts has placeholders and no summary element', async ({ page }) => {
    await page.goto('/?cw_test_part=card&slug=ws-undated');
    const card = page.locator('li.workshop-card');
    expect(await card.locator('[data-placeholder]').count()).toBe(4);
    expect(await card.locator('p.summary').count()).toBe(0);
  });
  test('cards do not overflow at 360px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/?cw_test_part=card&slug=ws-late');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const small = await page.evaluate(() => [...document.querySelectorAll('.workshop-card a')].map((a) => a.getBoundingClientRect().height).filter((h) => h < 44));
    expect(small).toEqual([]);
  });
});

test.describe('meta sanitizers', () => {
  const save = async (request, key, v) => (await (await q(request, { cw_test_meta: key, slug: 'ws-undated', v })).text()).trim();
  test('price accepts a plain number once separators and currency text are gone', async ({ request }) => {
    expect(await save(request, '_cw_price', '6,280 USD')).toBe('[6280]');
    expect(await save(request, '_cw_price', '$1,234.50')).toBe('[1234.50]');
    for (const bad of ['1,234.50.7', 'free', '-5', '0', '0.00', '12abc34', '1e3']) expect(await save(request, '_cw_price', bad), bad).toBe('[]');
  });
  test('a date that is not Y-m-d is stored empty', async ({ request }) => {
    expect(await save(request, '_cw_start_date', 'tomorrow')).toBe('[]');
    expect(await save(request, '_cw_start_date', '2099-02-30')).toBe('[]');
    expect(await save(request, '_cw_start_date', '2099-02-20')).toBe('[2099-02-20]');
    expect(await save(request, '_cw_start_date', '')).toBe('[]');
  });
  test('capacity keeps whole positive numbers only', async ({ request }) => {
    expect(await save(request, '_cw_capacity', '8 students')).toBe('[8]');
    for (const bad of ['-3', '2.5', '0', 'many']) expect(await save(request, '_cw_capacity', bad), bad).toBe('[]');
  });
  test('currency is allow-listed; an unknown or empty value is stored empty, never as USD; status is normalised', async ({ request }) => {
    expect(await save(request, '_cw_currency', 'eur')).toBe('[EUR]');
    expect(await save(request, '_cw_currency', 'gbp')).toBe('[GBP]');
    for (const code of ['USD', 'CAD', 'EUR', 'GBP', 'AUD', 'MXN', 'INR', 'ARS', 'JPY', 'NZD', 'CHF']) expect(await save(request, '_cw_currency', code), code).toBe(`[${code}]`);
    for (const bad of ['$$', 'XYZ', 'EURO', 'BRL', '', ' ']) expect(await save(request, '_cw_currency', bad), JSON.stringify(bad)).toBe('[]');
    expect(await save(request, '_cw_status', 'archived')).toBe('[upcoming]');
    expect(await save(request, '_cw_status', 'past')).toBe('[past]');
    await save(request, '_cw_status', 'upcoming');
  });
});

test.describe('date ranges', () => {
  const range = async (request, r, fmt) => (await (await q(request, fmt ? { cw_test_range: r, fmt } : { cw_test_range: r })).text()).trim();
  test('start only, end only, same day', async ({ request }) => {
    expect(await range(request, '2099-05-10,')).toBe('[May 10, 2099]');
    expect(await range(request, ',2099-05-17')).toBe('[May 17, 2099]');
    expect(await range(request, '2099-05-10,2099-05-10')).toBe('[May 10, 2099]');
  });
  test('one month, two months, two years', async ({ request }) => {
    expect(await range(request, '2099-05-10,2099-05-17')).toBe('[May 10–17, 2099]');
    expect(await range(request, '2099-09-28,2099-10-05')).toBe('[September 28 – October 5, 2099]');
    expect(await range(request, '2098-12-28,2099-01-04')).toBe('[December 28, 2098 – January 4, 2099]');
  });
  test('an end before the start is ignored', async ({ request }) => {
    expect(await range(request, '2099-05-17,2099-05-10')).toBe('[May 17, 2099]');
  });
  test('a day-first site format is respected', async ({ request }) => {
    expect(await range(request, '2099-05-10,2099-05-17', 'j F Y')).toBe('[10–17 May 2099]');
    expect(await range(request, '2099-09-28,2099-10-05', 'j F Y')).toBe('[28 September – 5 October 2099]');
    expect(await range(request, '2098-12-28,2099-01-04', 'j F Y')).toBe('[28 December 2098 – 4 January 2099]');
  });
  test('formats with escaped text or weekday names print both ends in full', async ({ request }) => {
    expect(await range(request, '2099-05-10,2099-05-17', 'j \\o\\f F Y')).toBe('[10 of May 2099 \u2013 17 of May 2099]');
    expect(await range(request, '2099-05-10,2099-05-17', 'j \\d\\e F \\d\\e Y')).toBe('[10 de May de 2099 \u2013 17 de May de 2099]');
    expect(await range(request, '2099-05-10,2099-05-17', 'l, F j, Y')).toBe('[Sunday, May 10, 2099 \u2013 Sunday, May 17, 2099]');
  });
  test('a numeric format prints no month once-only form', async ({ request }) => {
    expect(await range(request, '2099-05-10,2099-05-17', 'm/d/Y')).toBe('[05/10 – 05/17/2099]');
  });
  test('a workshop whose end is before its start shows the start only, and is not past', async ({ page, request }) => {
    await page.goto('/?cw_test_part=facts&slug=ws-badend');
    const text = await page.locator('dl.facts').innerText();
    expect(text).toContain('June 10, 2099');
    expect(text).not.toContain('June 1,');
    expect(text).not.toContain('–');
    expect((await (await q(request, { cw_test_past: '1', slug: 'ws-badend' })).text()).trim()).toBe('0');
  });
});

test.describe('password-protected workshops', () => {
  test('the facts part and the card print no facts', async ({ page }) => {
    for (const part of ['facts', 'card']) {
      await page.goto(`/?cw_test_part=${part}&slug=ws-protected`);
      const text = await page.locator('.cw-test-part').innerText();
      for (const leak of ['Test place P', '$1,111', 'July', 'Protected summary', 'Max: 5']) expect(text, `${part} ${leak}`).not.toContain(leak);
      expect(await page.locator('.cw-test-part dl.facts').count()).toBe(0);
      expect(await page.locator('.cw-test-part [data-placeholder]').count()).toBe(0);
    }
  });
  test('the page shows the password form and none of its facts', async ({ request }) => {
    const body = await (await request.get('/ws-protected/')).text();
    expect(body).toContain('post-password-form');
    for (const leak of ['Test place P', 'Protected summary', 'cw-test-password']) expect(body).not.toContain(leak);
  });
});

test.describe('meta box save handler', () => {
  const run = async (request, params) => (await q(request, { cw_test_save: '1', ...params })).json();
  const f = (o) => JSON.stringify(o);
  const empty = { _cw_start_date: null, _cw_end_date: null, _cw_place: null, _cw_price: null, _cw_currency: null, _cw_capacity: null, _cw_status: null, _cw_summary: null };
  const fields = { _cw_start_date: '2099-03-01', _cw_end_date: '2099-03-08', _cw_place: ' Somewhere <b>x</b> ', _cw_price: '6,280 USD', _cw_currency: 'eur', _cw_capacity: '8', _cw_status: 'past', _cw_summary: 'One.' };

  test('a missing or wrong nonce stores nothing', async ({ request }) => {
    expect(await run(request, { nonce: 'none', template: '1', f: f(fields) })).toEqual(empty);
    expect(await run(request, { nonce: 'bad', template: '1', f: f(fields) })).toEqual(empty);
  });
  test('a user without edit_post stores nothing', async ({ request }) => {
    expect(await run(request, { as: 'subscriber', template: '1', f: f(fields) })).toEqual(empty);
  });
  test('a valid nonce stores sanitised values', async ({ request }) => {
    expect(await run(request, { template: '1', f: f(fields) })).toEqual({
      _cw_start_date: '2099-03-01', _cw_end_date: '2099-03-08', _cw_place: 'Somewhere x', _cw_price: '6280',
      _cw_currency: 'EUR', _cw_capacity: '8', _cw_status: 'past', _cw_summary: 'One.',
    });
  });
  test('an empty submitted field deletes the meta row', async ({ request }) => {
    const seed = f({ _cw_place: 'Old', _cw_price: '100', _cw_capacity: '3', _cw_summary: 'Old.' });
    const out = await run(request, { template: '1', seed, f: f({ _cw_place: '', _cw_price: '', _cw_capacity: '', _cw_summary: '' }) });
    expect(out._cw_place).toBeNull();
    expect(out._cw_price).toBeNull();
    expect(out._cw_capacity).toBeNull();
    expect(out._cw_summary).toBeNull();
  });
  test('an end date before the start date is dropped', async ({ request }) => {
    const out = await run(request, { template: '1', f: f({ _cw_start_date: '2099-03-10', _cw_end_date: '2099-03-01' }) });
    expect(out._cw_start_date).toBe('2099-03-10');
    expect(out._cw_end_date).toBeNull();
  });
  test('ordinary pages do not collect default status; a changed value is kept; an unchosen currency is never stored', async ({ request }) => {
    const out = await run(request, { f: f({ _cw_status: 'upcoming', _cw_currency: '', _cw_place: 'Kept' }) });
    expect(out._cw_status).toBeNull();
    expect(out._cw_currency).toBeNull();
    expect(out._cw_place).toBe('Kept');
    const changed = await run(request, { f: f({ _cw_status: 'past', _cw_currency: 'GBP' }) });
    expect(changed._cw_status).toBe('past');
    expect(changed._cw_currency).toBe('GBP');
  });
  test('workshop pages store the status; a chosen currency is kept; an empty or unknown one leaves no row', async ({ request }) => {
    const out = await run(request, { template: '1', f: f({ _cw_status: 'upcoming', _cw_currency: 'USD' }) });
    expect(out._cw_status).toBe('upcoming');
    expect(out._cw_currency).toBe('USD');
    for (const v of ['', 'BRL', 'EURO']) expect((await run(request, { template: '1', seed: f({ _cw_currency: 'USD' }), f: f({ _cw_currency: v }) }))._cw_currency, v).toBeNull();
  });
  test('the currency field is a select: empty first option, no default, the fixed list, the stored choice selected', async ({ request }) => {
    const html = await (await q(request, { cw_test_wsbox: 'ws-late' })).text();
    const sel = html.match(/<select[^>]*id="_cw_currency"[^>]*>([\s\S]*?)<\/select>/);
    expect(sel, 'select').toBeTruthy();
    const opts = [...sel[1].matchAll(/<option value="([^"]*)"([^>]*)>([^<]*)<\/option>/g)].map((m) => ({ v: m[1], sel: /selected/.test(m[2]), t: m[3] }));
    expect(opts[0]).toEqual({ v: '', sel: false, t: 'Choose a currency' });
    for (const code of ['USD', 'CAD', 'EUR', 'GBP', 'AUD', 'MXN', 'INR', 'ARS', 'JPY', 'NZD', 'CHF']) expect(opts.map((o) => o.v), code).toContain(code);
    expect(opts.filter((o) => o.sel).map((o) => o.v)).toEqual(['USD']);
    const none = await (await q(request, { cw_test_wsbox: 'ws-undated' })).text();
    const noneSel = none.match(/<select[^>]*id="_cw_currency"[^>]*>([\s\S]*?)<\/select>/)[1];
    expect([...noneSel.matchAll(/<option value="([^"]*)"[^>]*selected/g)].map((m) => m[1])).toEqual(['']);
    expect(none).not.toMatch(/id="_cw_currency"[^>]*type="text"/);
  });
});
