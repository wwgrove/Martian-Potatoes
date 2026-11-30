import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('canonical, sharing metadata and sitemap agree with the Pages domain', () => {
  const html = read('index.html');
  const domain = read('CNAME').trim();
  const canonical = `https://${domain}/`;
  assert.match(html, new RegExp(`<link rel="canonical" href="${canonical.replaceAll('.', '\\.')}"\\s*>`));
  assert.ok(html.includes(`<meta property="og:url" content="${canonical}">`));
  for (const property of ['og:image', 'twitter:image']) {
    const url = html.match(new RegExp(`<meta (?:property|name)="${property}" content="([^"]+)"`))?.[1];
    assert.ok(url, `${property} is missing`);
    assert.equal(new URL(url).origin, new URL(canonical).origin);
    assert.ok(existsSync(new URL(`..${new URL(url).pathname}`, import.meta.url)), `${property} file is missing`);
  }
  assert.match(read('sitemap.xml'), /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.ok(read('sitemap.xml').includes(`<loc>${canonical}</loc>`));
  assert.ok(read('robots.txt').includes(`Sitemap: ${canonical}sitemap.xml`));
});

test('website structured data identifies the canonical site', () => {
  const html = read('index.html');
  const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(json, 'Website structured data is missing');
  const data = JSON.parse(json);
  assert.equal(data['@context'], 'https://schema.org');
  assert.equal(data['@type'], 'WebSite');
  assert.equal(data.name, 'Martian Potatoes');
  assert.equal(data.url, `https://${read('CNAME').trim()}/`);
});
