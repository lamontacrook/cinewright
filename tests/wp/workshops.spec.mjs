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
    for (const v of ['September 28 – October 5, 2099', 'Test place B', '$6,280 USD', 'Max 8 students']) expect(text).toContain(v);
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
  test('upcoming: start-date order, undated last, past and date-expired left out', async ({ request }) => {
    expect(await list(request, 'upcoming')).toEqual(['ws-early', 'ws-late', 'ws-undated']);
  });
  test('past: status past and date-expired workshops', async ({ request }) => {
    expect(await list(request, 'past')).toEqual(['ws-expired', 'ws-past']);
  });
  test('any: everything, by start date, undated last', async ({ request }) => {
    expect(await list(request, 'any')).toEqual(['ws-expired', 'ws-past', 'ws-early', 'ws-late', 'ws-undated']);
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
    const card = page.locator('article.workshop-card');
    await expect(card.locator('p.label-past')).toHaveText('Past workshop');
    expect(await card.locator('dl.facts.facts--compact').count()).toBe(1);
    await expect(card.locator('h3 a')).toHaveAttribute('href', /\/ws-expired\/$/);
  });
  test('an upcoming card has no past label and shows the summary', async ({ page }) => {
    await page.goto('/?cw_test_part=card&slug=ws-early');
    const card = page.locator('article.workshop-card');
    expect(await card.locator('.label-past').count()).toBe(0);
    await expect(card.locator('p.summary')).toHaveText('Early summary.');
  });
  test('a card with no facts has placeholders and no summary element', async ({ page }) => {
    await page.goto('/?cw_test_part=card&slug=ws-undated');
    const card = page.locator('article.workshop-card');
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
  test('price keeps digits and a decimal point', async ({ request }) => {
    expect(await save(request, '_cw_price', '6,280 USD')).toBe('[6280]');
    expect(await save(request, '_cw_price', '1,234.50.7')).toBe('[1234.507]');
    expect(await save(request, '_cw_price', 'free')).toBe('[]');
  });
  test('a date that is not Y-m-d is stored empty', async ({ request }) => {
    expect(await save(request, '_cw_start_date', 'tomorrow')).toBe('[]');
    expect(await save(request, '_cw_start_date', '2099-02-30')).toBe('[]');
    expect(await save(request, '_cw_start_date', '2099-02-20')).toBe('[2099-02-20]');
    expect(await save(request, '_cw_start_date', '')).toBe('[]');
  });
  test('capacity, currency and status are normalised', async ({ request }) => {
    expect(await save(request, '_cw_capacity', '8 students')).toBe('[8]');
    expect(await save(request, '_cw_capacity', '-3')).toBe('[3]');
    expect(await save(request, '_cw_capacity', '0')).toBe('[]');
    expect(await save(request, '_cw_currency', 'eur')).toBe('[EUR]');
    expect(await save(request, '_cw_currency', '$$')).toBe('[USD]');
    expect(await save(request, '_cw_status', 'archived')).toBe('[upcoming]');
    expect(await save(request, '_cw_status', 'past')).toBe('[past]');
    await save(request, '_cw_status', 'upcoming');
  });
});
