import { test, expect } from '@playwright/test';

test('front page renders cleanly', async ({ request }) => {
  const res = await request.get('/');
  expect(res.status()).toBe(200);
  const body = await res.text();
  expect(body).toContain('<html lang=');
  for (const word of ['Warning:', 'Notice:', 'Deprecated:']) {
    expect(body).not.toContain(word);
  }
});

test('the active theme is cinewright', async ({ request }) => {
  // /wp-json/ does not name the theme to anonymous visitors, so ask the
  // authenticated-free way: the theme's own stylesheet URL on the front page,
  // plus the REST index being reachable.
  const index = await request.get('/wp-json/');
  expect(index.status()).toBe(200);
  expect((await index.json()).namespaces).toContain('wp/v2');
  const html = await (await request.get('/')).text();
  expect(html).toContain('/wp-content/themes/cinewright/');
});
