import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, access, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { build, root } from '../scripts/build.mjs';

for (const [domain, expected] of [['nkovacevic.rs', 'sr-Latn'], ['nkovacevic.com', 'en']]) {
  test(`${domain}: language, links, metadata and legacy resources`, async (t) => {
    const temporary = await mkdtemp(path.join(os.tmpdir(), 'portfolio-'));
    t.after(() => rm(temporary, { recursive: true, force: true }));
    const output = await build({ domain, output: path.join(temporary, 'dist') });
    const home = await readFile(path.join(output, 'index.html'), 'utf8');
    assert.ok(home.includes(`<html lang="${expected}">`));
    for (const route of ['', 'sr', 'en']) {
      const directory = path.join(output, route);
      const html = await readFile(path.join(directory, 'index.html'), 'utf8');
      const english = route ? route === 'en' : expected === 'en';
      const switchUrl = html.match(/class="locale" href="([^"]+)"/)[1];
      const currentUrl = `https://${domain}/${route ? `${route}/index.html` : ''}`;
      assert.equal(new URL(switchUrl, currentUrl).pathname, english ? '/sr/index.html' : '/en/index.html');
      assert.doesNotMatch(html, /\{\{|undefined/);
      assert.ok(html.includes(english ? 'Open source contributions' : 'Open source doprinosi'));
      assert.ok(html.includes(english ? 'Email address copied.' : 'Imejl adresa je kopirana.'));
      assert.ok(html.includes(`rel="canonical" href="https://nkovacevic.${english ? 'com' : 'rs'}/"`));
      assert.match(html, /hreflang="sr-Latn" href="https:\/\/nkovacevic.rs\/"/);
      assert.match(html, /hreflang="en" href="https:\/\/nkovacevic.com\/"/);
      assert.equal((html.match(/class="card"/g) || []).length, 6);
      const canonicalHost = english ? 'nkovacevic.com' : 'nkovacevic.rs';
      assert.ok((await readFile(path.join(directory, 'robots.txt'), 'utf8')).includes(`https://${canonicalHost}/sitemap.xml`));
      assert.ok((await readFile(path.join(directory, 'sitemap.xml'), 'utf8')).includes(`<loc>https://${canonicalHost}/</loc>`));
      for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
        if (/^(?:https?:|mailto:)/.test(url)) continue;
        const [pathname, hash] = url.split('#');
        if (!pathname) {
          assert.ok(html.includes(`id="${hash}"`), `Missing section ${url}`);
          continue;
        }
        const target = path.resolve(directory, pathname.split('?')[0]);
        await access(target.endsWith(path.sep) || url.endsWith('/') ? path.join(target, 'index.html') : target);
      }
    }
    for (const name of ['data-analyzer', 'analysis-service', 'data-monitor', 'sensor-data-simulator', 'data-indexer']) {
      const relative = `xsd/diplomski-config/${name}.xsd`;
      assert.deepEqual(await readFile(path.join(output, relative)), await readFile(path.join(root, relative)));
    }
    await assert.rejects(access(path.join(output, 'src')));
    await assert.rejects(access(path.join(output, '.git')));
  });
}

test('reject unsupported domains before writing output', async () => {
  await assert.rejects(build({ domain: 'example.com' }), /Unsupported domain/);
});

test('switching language preserves the section and works without clipboard support', async () => {
  const source = await readFile(path.join(root, 'site.js'), 'utf8');
  let href = '../en/index.html';
  const localeLink = { getAttribute: () => href, set href(value) { href = value; } };
  const events = {};
  const location = { href: 'https://nkovacevic.rs/sr/index.html#projects', hash: '#projects' };
  vm.runInNewContext(source, {
    document: { querySelector: (selector) => selector === '.locale' ? localeLink : { hidden: true } },
    navigator: {}, location, URL,
    window: { addEventListener: (event, callback) => { events[event] = callback; } }
  });
  assert.equal(href, 'https://nkovacevic.rs/en/index.html#projects');
  location.hash = '#contact';
  events.hashchange();
  assert.equal(href, 'https://nkovacevic.rs/en/index.html#contact');
});

test('clipboard success and failure use the rendered language', async () => {
  const source = await readFile(path.join(root, 'site.js'), 'utf8');
  for (const fail of [false, true]) {
    const events = {};
    const status = { textContent: '' };
    const button = { hidden: true, dataset: { success: 'Copied', error: 'Try manually' }, addEventListener: (event, callback) => { events[event] = callback; } };
    vm.runInNewContext(source, {
      document: { querySelector: (selector) => ({ '#copy-email': button, '#email-address': { textContent: 'contact@nkovacevic.com' }, '#email-status': status })[selector] },
      navigator: { clipboard: { writeText: async (address) => { assert.equal(address, 'contact@nkovacevic.com'); if (fail) throw new Error('Denied'); } } },
      window: {}
    });
    assert.equal(button.hidden, false);
    await events.click();
    assert.equal(status.textContent, fail ? 'Try manually' : 'Copied');
  }
});
