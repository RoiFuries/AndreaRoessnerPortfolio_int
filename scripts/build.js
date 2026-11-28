#!/usr/bin/env node
/* Build step for SEO. Run `node scripts/build.js` after editing js/data.js.
   - Generates one static page per project: proyectos/<slug>/index.html
   - Rewrites the <!-- seo:start -->…<!-- seo:end --> block (title, description,
     canonical, Open Graph, Twitter, JSON-LD) of every public page
   - Rewrites the crawlable project list (<!-- build:list -->) on category pages
   - Writes sitemap.xml and robots.txt
   No dependencies; plain Node. */
var fs = require('fs');
var path = require('path');

var ROOT = path.join(__dirname, '..');
var SITE = 'https://andrearoessner.com';
var NAME = 'Andrea Roessner';
var HOME_OG = 'assets/comerciales-bg_.jpg';
var LINKS = ['https://www.instagram.com/andrea.roessner/', 'https://vimeo.com/andrearoessner'];

// Load data.js in a fake browser environment.
var sandbox = { window: {} };
new Function('window', fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8'))(sandbox.window);
var PROJECTS = sandbox.window.PROJECTS;
var galleryImageSrc = sandbox.window.galleryImageSrc;

var CATS = {
  commercials: { file: 'comerciales.html', label: 'Comerciales', bg: 'assets/comerciales-bg_.jpg',
    title: NAME + ' — Comerciales | Production Designer',
    desc: 'Proyectos de diseño de producción para comerciales de Andrea Roessner: Tonal, Upper Deck, Mabe, Doritos, Toyota, Price Travel y más.' },
  videoclips: { file: 'videoclips.html', label: 'Ficción y Videoclips', bg: 'assets/videoclips-bg_.jpg',
    title: NAME + ' — Ficción y Videoclips | Production Designer',
    desc: 'Diseño de producción para ficción, series y videoclips por Andrea Roessner: El Llamado, Road To A Million, Control Z, Wave To Earth y más.' },
  stagedesign: { file: 'escenografias.html', label: 'Escenografías', bg: 'assets/escenografias-bg_.jpg',
    title: NAME + ' — Escenografías | Production Designer',
    desc: 'Escenografías y diseño de escenarios de Andrea Roessner: Corona Capital, Heaven And Hell, LOL Argentina, Leo Netflix y Mujeres Asesinas.' }
};

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function ld(obj) { return '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</script>'; }
function encPath(p) { return p.split('/').map(encodeURIComponent).join('/'); }

var PERSON = { '@type': 'Person', '@id': SITE + '/#person', name: NAME, url: SITE + '/',
  jobTitle: 'Production Designer', sameAs: LINKS, email: 'hello@andrearoessner.com',
  address: { '@type': 'PostalAddress', addressLocality: 'Ciudad de México', addressCountry: 'MX' } };

// rel: path of the page relative to site root ('' = home). base: prefix to reach root from the page.
function seoBlock(o) {
  var url = SITE + '/' + o.rel;
  var img = SITE + '/' + encPath(o.image);
  var lines = [
    '<title>' + esc(o.title) + '</title>',
    '<meta name="description" content="' + esc(o.desc) + '">',
    '<link rel="canonical" href="' + url + '">',
    '<script src="' + o.base + 'js/analytics.js" defer></script>',
    '<link rel="icon" href="' + o.base + 'assets/favicon.svg" type="image/svg+xml">',
    '<link rel="icon" href="' + o.base + 'assets/favicon-48.png" type="image/png" sizes="48x48">',
    '<link rel="apple-touch-icon" href="' + o.base + 'assets/apple-touch-icon.png">',
    '<meta property="og:type" content="' + (o.ogType || 'website') + '">',
    '<meta property="og:site_name" content="' + NAME + '">',
    '<meta property="og:title" content="' + esc(o.title) + '">',
    '<meta property="og:description" content="' + esc(o.desc) + '">',
    '<meta property="og:url" content="' + url + '">',
    '<meta property="og:image" content="' + img + '">',
    '<meta property="og:locale" content="es_MX">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + esc(o.title) + '">',
    '<meta name="twitter:description" content="' + esc(o.desc) + '">',
    '<meta name="twitter:image" content="' + img + '">'
  ];
  if (o.jsonld) lines.push(ld(o.jsonld));
  return '<!-- seo:start -->\n' + lines.join('\n') + '\n<!-- seo:end -->';
}

function injectSeo(html, block) {
  if (html.indexOf('<!-- seo:start -->') !== -1) {
    return html.replace(/<!-- seo:start -->[\s\S]*?<!-- seo:end -->/, function () { return block; });
  }
  // first run: replace the hand-written title + description
  return html
    .replace(/<title>[\s\S]*?<\/title>\s*<meta name="description"[^>]*>/, function () { return block; });
}

function writePage(file, fn) {
  var p = path.join(ROOT, file);
  var html = fn(fs.readFileSync(p, 'utf8'));
  fs.writeFileSync(p, html);
}

var urls = [];

// ---------- hand-written pages ----------
writePage('index.html', function (html) {
  urls.push({ loc: SITE + '/', pri: '1.0' });
  return injectSeo(html, seoBlock({
    rel: '', base: '', image: HOME_OG,
    title: NAME + ' — Production Designer en México',
    desc: 'Portafolio de Andrea Roessner, Production Designer en Ciudad de México: diseño de producción para comerciales, ficción, videoclips y escenografías.',
    jsonld: { '@context': 'https://schema.org', '@graph': [
      PERSON,
      { '@type': 'WebSite', '@id': SITE + '/#website', url: SITE + '/', name: NAME, inLanguage: ['es', 'en', 'de'], publisher: { '@id': SITE + '/#person' } }
    ] }
  }));
});

Object.keys(CATS).forEach(function (key) {
  var c = CATS[key];
  urls.push({ loc: SITE + '/' + c.file, pri: '0.8' });
  var items = PROJECTS.filter(function (p) { return p.category === key; });
  var list = '<!-- build:list -->\n<nav class="sr-only" aria-label="' + esc(c.label) + '">\n<ul>\n' +
    items.map(function (p) { return '<li><a href="proyectos/' + p.slug + '/">' + esc(p.title) + '</a></li>'; }).join('\n') +
    '\n</ul>\n</nav>\n<!-- /build:list -->';
  writePage(c.file, function (html) {
    html = injectSeo(html, seoBlock({
      rel: c.file, base: '', image: c.bg, title: c.title, desc: c.desc,
      jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: c.label + ' — ' + NAME, url: SITE + '/' + c.file,
        about: { '@id': SITE + '/#person' },
        mainEntity: { '@type': 'ItemList', itemListElement: items.map(function (p, i) {
          return { '@type': 'ListItem', position: i + 1, url: SITE + '/proyectos/' + p.slug + '/', name: p.title };
        }) } }
    }));
    if (html.indexOf('<!-- build:list -->') !== -1) {
      return html.replace(/<!-- build:list -->[\s\S]*?<!-- \/build:list -->/, function () { return list; });
    }
    return html.replace('<section class="category-hero">', function () { return list + '\n\n  <section class="category-hero">'; });
  });
});

urls.push({ loc: SITE + '/contacto.html', pri: '0.6' });
writePage('contacto.html', function (html) {
  return injectSeo(html, seoBlock({
    rel: 'contacto.html', base: '', image: HOME_OG,
    title: NAME + ' — Contacto | Production Designer',
    desc: 'Contacta a Andrea Roessner para proyectos de diseño de producción en comerciales, ficción, videoclips y escenografías. hello@andrearoessner.com',
    jsonld: { '@context': 'https://schema.org', '@type': 'ContactPage', url: SITE + '/contacto.html', about: { '@id': SITE + '/#person' } }
  }));
});

// links.html: link-in-bio page, kept out of the index
writePage('links.html', function (html) {
  if (html.indexOf('name="robots"') === -1) {
    html = html.replace(/(<meta name="description"[^>]*>)/, function (m) { return m + '\n<meta name="robots" content="noindex, follow">\n<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">\n<link rel="icon" href="assets/favicon-48.png" type="image/png" sizes="48x48">\n<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">'; });
  }
  if (html.indexOf('js/analytics.js') === -1) {
    html = html.replace('</head>', function () { return '<script src="js/analytics.js" defer></script>\n</head>'; });
  }
  return html;
});

// ---------- project pages ----------
var template = fs.readFileSync(path.join(__dirname, 'project.template.html'), 'utf8');
var outDir = path.join(ROOT, 'proyectos');
fs.mkdirSync(outDir, { recursive: true });
fs.readdirSync(outDir).forEach(function (d) {
  var full = path.join(outDir, d);
  if (fs.statSync(full).isDirectory() && !PROJECTS.some(function (p) { return p.slug === d; })) {
    fs.rmSync(full, { recursive: true });
  }
});

PROJECTS.forEach(function (p) {
  var c = CATS[p.category];
  var credits = [];
  if (p.director) credits.push('Dirección: ' + p.director);
  if (p.dop) credits.push('Fotografía: ' + p.dop);
  else if (p.productora) credits.push('Productora: ' + p.productora);
  var desc = p.title + ' — ' + c.label.toLowerCase() + '. Diseño de producción por ' + NAME + '. ' + credits.join('. ') + (credits.length ? '.' : '');
  var first = p.gallery && p.gallery[0];
  var image = first ? galleryImageSrc(p, first, 'assets/img/') : c.bg;
  var rel = 'proyectos/' + p.slug + '/';
  urls.push({ loc: SITE + '/' + rel, pri: '0.7' });

  var work = { '@context': 'https://schema.org', '@type': 'CreativeWork', name: p.title, url: SITE + '/' + rel,
    description: desc, image: SITE + '/' + encPath(image), genre: c.label,
    creator: { '@id': SITE + '/#person' }, author: PERSON };
  if (p.director) work.director = { '@type': 'Person', name: p.director };
  if (p.productora) work.productionCompany = { '@type': 'Organization', name: p.productora };
  if (p.videoId) work.video = { '@type': 'VideoObject', name: p.title, description: desc,
    embedUrl: 'https://player.vimeo.com/video/' + p.videoId, thumbnailUrl: SITE + '/' + encPath(image) };
  work.breadcrumb = { '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: NAME, item: SITE + '/' },
    { '@type': 'ListItem', position: 2, name: c.label, item: SITE + '/' + c.file },
    { '@type': 'ListItem', position: 3, name: p.title, item: SITE + '/' + rel } ] };

  var html = template
    .replace('<!-- seo -->', function () { return seoBlock({ rel: rel, base: '../../', image: image, ogType: 'article',
      title: (p.title + ' — ' + c.label + ' | ' + NAME).length > 60 ? p.title + ' | ' + NAME : p.title + ' — ' + c.label + ' | ' + NAME, desc: desc, jsonld: work }); })
    .replace('{{SLUG}}', p.slug)
    .replace('{{CATEGORY}}', p.category)
    .replace('{{TITLE}}', esc(p.title))
    .replace('{{LISTPAGE}}', c.file)
    .replace('{{LISTLABEL}}', esc(c.label))
    .replace('{{DESC}}', esc(desc));
  fs.mkdirSync(path.join(outDir, p.slug), { recursive: true });
  fs.writeFileSync(path.join(outDir, p.slug, 'index.html'), html);
});

// ---------- sitemap + robots ----------
var today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(function (u) { return '  <url><loc>' + u.loc + '</loc><lastmod>' + today + '</lastmod><priority>' + u.pri + '</priority></url>'; }).join('\n') +
  '\n</urlset>\n');
fs.writeFileSync(path.join(ROOT, 'robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: ' + SITE + '/sitemap.xml\n');
console.log('OK: ' + PROJECTS.length + ' project pages, ' + urls.length + ' urls in sitemap');
