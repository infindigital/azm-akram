/* Builds the static site: src/pages + src/parts + src/css + src/js -> site/ */
import { readFileSync as read, writeFileSync as write, readdirSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';

const URL_ = 'https://azm-arkan.com/';
const tel = '<a href="tel:+971544706222">+971 54 4706222</a>';
const part = n => read(`src/parts/${n}`, 'utf8').trim();

mkdirSync('site/assets/js', { recursive: true }); mkdirSync('site/assets/css', { recursive: true });
await build({ entryPoints: ['src/js/tower.js', 'src/js/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', outdir: 'site/assets/js' });
await build({ entryPoints: ['src/css/style.css'], minify: true, outdir: 'site/assets/css' });
const v = createHash('md5').update(['css/style.css', 'js/main.js', 'js/tower.js'].map(f => read(`site/assets/${f}`)).join()).digest('hex').slice(0, 8);

const levels = [
  ['On the roof', [['vrf-vrv', 'VRF / VRV systems'], ['heat-pumps', 'Heat pumps']]],
  ['On every floor', [['air-conditioning', 'Air conditioning']]],
  ['In the risers', [['electrical', 'Electrical'], ['plumbing-mep', 'Plumbing and MEP']]],
  ['In the plant room', [['chillers', 'Chillers'], ['plant-management', 'Plant management (CPMS)']]],
  ['Through the year', [['maintenance', 'Annual maintenance (AMC)']]]
];
const services = levels.flatMap(l => l[1]);
const cur = (p, page) => p === page ? ' aria-current="page"' : '';

const header = page => `<header class="nav${page === 'index' ? ' over' : ''}">
  <a class="brand" href="index.html" aria-label="AZM-ARKAN Technical Services LLC, home">${part('logo.svg')}</a>
  <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
  <nav class="menu" id="menu" aria-label="Main">
    <div class="has-mega">
      <a href="services.html"${cur('services', page)}>Services</a><button class="mega-btn" type="button" aria-expanded="false" aria-controls="mega" aria-label="Show all services"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button>
      <div class="mega" id="mega">${levels.map(([n, l]) => `<div><b>${n}</b>${l.map(([h, t]) => `<a href="${h}.html"${cur(h, page)}>${t}</a>`).join('')}</div>`).join('')}</div>
    </div>
    <a href="buildings.html"${cur('buildings', page)}>Buildings</a>
    <a href="maintenance.html"${cur('maintenance', page)}>Maintenance</a>
    <a href="company.html"${cur('company', page)}>Company</a>
    <span class="nav-end">${tel.replace('<a ', '<a class="nav-tel" ')}<a class="btn" href="contact.html"${cur('contact', page)}>Request a service</a></span>
  </nav>
</header>`;

/* a small section of the building, with the level this service lives on filled in */
const places = { roof: 'On the roof', floors: 'On every floor', risers: 'In the risers', plant: 'In the plant room', chillers: 'On the roof or in the plant room', whole: 'Through the whole building' };
const where = k => `<p class="where"><svg viewBox="0 0 34 46" aria-hidden="true" data-at="${k}"><path class="roof" d="M9 4h6v5H9zM18 4h7v5h-7z"/><path class="floors" d="M6 10h11v6H6zM6 17h11v6H6zM6 24h11v6H6zM22 10h6v6h-6zM22 17h6v6h-6zM22 24h6v6h-6z"/><path class="risers" d="M18 10h3v20h-3z"/><path class="ground" d="M0 31.500h34"/><path class="plant" d="M6 33h22v9H6z"/></svg><span><a href="services.html">Services</a>${places[k]}</span></p>`;

const closing = `<section class="closing">
  <img src="assets/img/canal.webp" width="2000" height="1000" loading="lazy" alt="Business Bay in Dubai seen across the water">
  <div class="wrap"><h2>Something not right? Talk to us.</h2>${tel.replace('<a ', '<a class="big-tel" ')}
  <p class="actions"><a class="btn btn-white" href="contact.html">Send an enquiry</a><a class="btn btn-line" href="https://wa.me/971544706222">Message us on WhatsApp</a></p></div>
</section>`;

const footer = `<footer class="foot"><div class="wrap">
  <div class="foot-brand">${part('logo-light.svg')}<a href="https://wa.me/971544706222">Message us on WhatsApp</a></div>
  <nav aria-label="Company"><b>Company</b><a href="company.html">About</a><a href="buildings.html">Buildings</a><a href="services.html">Services</a><a href="contact.html">Contact</a></nav>
  <nav class="foot-services" aria-label="Services"><b>Services</b>${services.map(([h, t]) => `<a href="${h}.html">${t}</a>`).join('')}</nav>
  <address><b>Office</b>Office 901, Iris Bay<br>Business Bay<br>Dubai, UAE<br>${tel}<a href="mailto:info@azm-arkan.com">info@azm-arkan.com</a></address>
  <p class="legal">© <span id="yr">${new Date().getFullYear()}</span> AZM-ARKAN Technical Services LLC</p>
</div></footer>`;

const schema = JSON.stringify({ '@context': 'https://schema.org', '@type': 'HVACBusiness', name: 'AZM-ARKAN Technical Services LLC', url: URL_, description: 'HVAC, chiller systems and MEP maintenance in Dubai.', telephone: '+971544706222', email: 'info@azm-arkan.com', address: { '@type': 'PostalAddress', streetAddress: 'Office 901, Iris Bay, Business Bay', addressLocality: 'Dubai', addressCountry: 'AE' }, areaServed: 'AE' });

const pages = readdirSync('src/pages').filter(f => f.endsWith('.html')).map(f => f.slice(0, -5));
for (const page of pages) {
  const [, head, src] = read(`src/pages/${page}.html`, 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const meta = Object.fromEntries(head.split('\n').map(l => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]));
  const body = src.replace('<!-- closing -->', closing).replace(/<!-- where:(\w+) -->/g, (_, k) => where(k)).replace(/<!-- part:([\w-]+) -->/g, (_, n) => part(n + '.html'));
  let html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${meta.title}</title>
<meta name="description" content="${meta.description}">
${page === '404' ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${URL_}${page === 'index' ? '' : page + '.html'}">`}
<meta name="theme-color" content="#eaf0f5">
<meta property="og:title" content="${meta.title}">
<meta property="og:description" content="${meta.description}">
<meta property="og:type" content="website">
<meta property="og:image" content="${URL_}assets/img/og.jpg">
<link rel="icon" href="assets/img/logo/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/img/logo/apple-touch-icon.png">
<link rel="preload" href="assets/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/css/style.css?v=${v}">
<script type="application/ld+json">${schema}</script>
</head>
<body class="p-${page}">
<a class="skip" href="#main">Skip to content</a>
${header(page)}
<main id="main">
${body.trim()}
</main>
${footer}
<script type="module" src="assets/js/main.js?v=${v}"></script>${page === 'index' ? `\n<script type="module" src="assets/js/tower.js?v=${v}"></script>` : ''}
</body>
</html>
`;
  /* the error page can be served from any address, so its links start at the root */
  if (page === '404') html = html.replace(/(href|src)="(?!https?:|#|\/|tel:|mailto:)/g, '$1="/');
  write(`site/${page}.html`, html);
}
write('site/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter(p => p !== '404').map(p => `<url><loc>${URL_}${p === 'index' ? '' : p + '.html'}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`Built ${pages.length} pages, version ${v}`);
