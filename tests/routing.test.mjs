import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const edge = await readFile(new URL('../infra/cloudfront-viewer-request.js', import.meta.url), 'utf8');
const browser = await readFile(new URL('../locale.js', import.meta.url), 'utf8');

test('one CloudFront distribution routes each domain before cache lookup', () => {
  const context = vm.createContext({});
  vm.runInContext(edge, context);
  for (const [host, locale] of [['nkovacevic.com', 'en'], ['www.nkovacevic.com', 'en'], ['nkovacevic.rs', 'sr'], ['www.nkovacevic.rs', 'sr']]) {
    for (const [uri, expected] of [
      ['/', `/${locale}/index.html`], ['/index.html', `/${locale}/index.html`],
      ['/robots.txt', `/${locale}/robots.txt`], ['/sitemap.xml', `/${locale}/sitemap.xml`],
      ['/en', '/en/index.html'], ['/en/', '/en/index.html'], ['/sr/', '/sr/index.html'],
      ['/style.css', '/style.css'], ['/res/portrait.jpg', '/res/portrait.jpg'],
      ['/xsd/diplomski-config/data-analyzer.xsd', '/xsd/diplomski-config/data-analyzer.xsd'],
      ['/missing.html', '/missing.html']
    ]) {
      const querystring = { campaign: { value: 'portfolio' } };
      const result = context.handler({ request: { uri, headers: { host: { value: host } }, querystring } });
      assert.equal(result.uri, expected, `${host}${uri}`);
      assert.equal(result.querystring, querystring);
    }
  }
});

test('browser fallback honors domain defaults and explicit language choices', () => {
  for (const [host, pathname, language, expected] of [
    ['nkovacevic.com', '/', 'sr-Latn', 'https://nkovacevic.com/en/index.html?ref=test#projects'],
    ['www.nkovacevic.rs', '/', 'en', 'https://www.nkovacevic.rs/sr/index.html?ref=test#projects'],
    ['nkovacevic.com', '/', 'en', undefined],
    ['nkovacevic.rs', '/en/', 'en', undefined],
    ['nkovacevic.com', '/sr/index.html', 'sr-Latn', undefined],
    ['localhost', '/', 'sr-Latn', undefined]
  ]) {
    let redirected;
    const location = { hostname: host, pathname, href: `https://${host}${pathname}?ref=test#projects`, search: '?ref=test', hash: '#projects', replace: (url) => { redirected = url; } };
    vm.runInNewContext(browser, { document: { documentElement: { lang: language } }, location, URL });
    assert.equal(redirected, expected, `${host}${pathname}`);
  }
});
