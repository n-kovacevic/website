// CloudFront Functions, JavaScript runtime 2.0, viewer-request association.
// Rewrite before cache lookup so the two home languages have separate keys.
function handler(event) {
  var request = event.request;
  var host = request.headers.host.value.toLowerCase().replace(/^www\./, '');
  var language = host === 'nkovacevic.rs' ? 'sr' : 'en';
  var uri = request.uri;

  if (uri === '/' || uri === '/index.html') {
    request.uri = '/' + language + '/index.html';
  } else if (uri === '/robots.txt' || uri === '/sitemap.xml') {
    request.uri = '/' + language + uri;
  } else if (/^\/(sr|en)\/?$/.test(uri)) {
    request.uri = uri.replace(/\/$/, '') + '/index.html';
  }
  return request;
}
