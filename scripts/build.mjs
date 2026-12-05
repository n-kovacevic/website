import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const domains = { 'nkovacevic.rs': 'sr', 'nkovacevic.com': 'en' };

const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

export async function build({ domain = 'nkovacevic.com', output = path.join(root, 'dist') } = {}) {
  if (!Object.hasOwn(domains, domain)) throw new Error(`Unsupported domain: ${domain}`);
  // This directory belongs to the build; never accept a source directory as output.
  output = path.resolve(output);
  if (output === root.replace(/\/$/, '') || !path.basename(output).startsWith('dist')) {
    throw new Error('Build output must be a dedicated dist directory');
  }
  const template = await readFile(path.join(root, 'index.html'), 'utf8');
  const translations = JSON.parse(await readFile(path.join(root, 'src/translations.json'), 'utf8'));
  const keys = Object.keys(translations.sr).sort();
  if (JSON.stringify(keys) !== JSON.stringify(Object.keys(translations.en).sort())) {
    throw new Error('Translations must have matching keys');
  }
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  for (const asset of ['res', 'xsd', 'style.css', 'site.js', 'locale.js']) {
    await cp(path.join(root, asset), path.join(output, asset), { recursive: true });
  }
  for (const route of ['', 'sr', 'en']) {
    const locale = route || domains[domain];
    const other = locale === 'sr' ? 'en' : 'sr';
    const values = {
      ...translations[locale],
      canonical: locale === 'sr' ? 'https://nkovacevic.rs/' : 'https://nkovacevic.com/',
      assetPrefix: route ? '../' : '',
      switchHref: `${route ? '../' : ''}${other}/index.html`
    };
    const html = template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
      if (!Object.hasOwn(values, key) || typeof values[key] !== 'string') {
        throw new Error(`Missing translation: ${locale}.${key}`);
      }
      return escape(values[key]);
    });
    const directory = path.join(output, route);
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, 'index.html'), html);
  }
  // The edge function selects these documents by host just like the home page.
  // Root copies provide a default for a plain static development server.
  for (const route of ['', 'sr', 'en']) {
    const host = route ? (route === 'sr' ? 'nkovacevic.rs' : 'nkovacevic.com') : domain;
    await writeFile(path.join(output, route, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: https://${host}/sitemap.xml\n`);
    await writeFile(path.join(output, route, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://${host}/</loc></url></urlset>\n`);
  }
  return output;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 2 || args[0] !== '--domain')) {
    throw new Error('Usage: npm run build -- [--domain nkovacevic.rs|nkovacevic.com]');
  }
  console.log(`Built ${await build({ domain: args[1] })}`);
}
