import { test, expect } from '@playwright/test';

// Every Playwright context is fresh and anonymous: the server runs without a login step.

test('front page renders cleanly', async ({ request }) => {
  const res = await request.get('/');
  expect(res.status()).toBe(200);
  const body = await res.text();
  expect(body).toContain('<html lang=');
  // PHP prints "<b>Warning</b>:" in HTML; strip tags so "Warning:" matches either form.
  const text = body.replace(/<[^>]+>/g, '');
  for (const word of ['Warning:', 'Notice:', 'Deprecated:', 'Fatal error:']) {
    expect(text).not.toContain(word);
  }
});

test('visitors are anonymous: no admin bar', async ({ request }) => {
  const body = await (await request.get('/')).text();
  expect(body).not.toContain('wpadminbar');
  expect(body).not.toContain('admin-bar.css');
});

test('the active theme is cinewright', async ({ request }) => {
  const index = await request.get('/wp-json/');
  expect(index.status()).toBe(200);
  expect((await index.json()).namespaces).toContain('wp/v2');
  const html = await (await request.get('/')).text();
  expect(html).toContain('/wp-content/themes/cinewright/');
  const css = await request.get('/wp-content/themes/cinewright/style.css');
  expect(css.status()).toBe(200);
});

for (const path of ['/dancing-in-the-streets/', '/contact/']) {
  test(`pretty permalink ${path} returns 200`, async ({ request }) => {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status()).toBe(200);
  });
}
