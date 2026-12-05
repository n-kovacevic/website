// Domain defaults are independent of the host provider. Explicit language URLs
// always win, so visitors can read either language on either domain.
(() => {
  if (/\/(?:sr|en)(?:\/|\/index\.html)?$/.test(location.pathname)) return;
  const language = {
    'nkovacevic.rs': 'sr-Latn',
    'nkovacevic.com': 'en'
  }[location.hostname.replace(/^www\./, '')];
  if (!language || document.documentElement.lang === language) return;
  const route = language === 'en' ? 'en' : 'sr';
  const target = new URL(`./${route}/index.html`, location.href);
  target.search = location.search;
  target.hash = location.hash;
  location.replace(target.href);
})();
