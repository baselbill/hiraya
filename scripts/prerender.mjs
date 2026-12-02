// After `vite build`, render the homepage into dist/index.html and the
// language copies. /menu and /kasse are separate Vite entries and are not touched.
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { createServer } from 'vite';

const SITE = 'https://hiraya.ch';
const LANGS = ['de', 'en', 'fr', 'it'];
const HREFLANG = [
  ['de', `${SITE}/`],
  ['en', `${SITE}/en/`],
  ['fr', `${SITE}/fr/`],
  ['it', `${SITE}/it/`],
  ['x-default', `${SITE}/`],
];

const META = {
  de: {
    title: 'Hiraya - Asian Fusion Sushi in Binningen bei Basel',
    description: 'Hiraya - Asian Fusion Sushi in Binningen bei Basel: Fusion-Sushi und Poke Bowls von Chef Gher. Bestellen über Just Eat und Uber Eats.',
    imageAlt: 'Hiraya, Paradiesstrasse 2A, Binningen',
    locale: 'de_CH',
  },
  en: {
    title: 'Hiraya - Asian Fusion Sushi in Binningen near Basel',
    description: 'Hiraya - Asian Fusion Sushi in Binningen, near Basel: fusion sushi and poke bowls by chef Gher. Order on Just Eat and Uber Eats.',
    imageAlt: 'Hiraya, Paradiesstrasse 2A, Binningen',
    locale: 'en_GB',
  },
  fr: {
    title: 'Hiraya - Asian Fusion Sushi à Binningen, près de Bâle',
    description: 'Hiraya - Asian Fusion Sushi à Binningen, près de Bâle : sushis fusion et poke bowls du chef Gher. Commandez sur Just Eat et Uber Eats.',
    imageAlt: 'Hiraya, Paradiesstrasse 2A, Binningen',
    locale: 'fr_CH',
  },
  it: {
    title: 'Hiraya - Asian Fusion Sushi a Binningen, vicino a Basilea',
    description: 'Hiraya - Asian Fusion Sushi a Binningen, vicino a Basilea: sushi fusion e poke bowl dello chef Gher. Ordina su Just Eat e Uber Eats.',
    imageAlt: 'Hiraya, Paradiesstrasse 2A, Binningen',
    locale: 'it_CH',
  },
};

function esc(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function setMeta(html, attr, key, value) {
  const re = new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`);
  if (!re.test(html)) throw new Error(`missing meta ${attr}="${key}"`);
  return html.replace(re, `$1${esc(value)}$2`);
}

function applyHead(html, lang, canonical) {
  const meta = META[lang];
  let out = html.replace(/<html lang="[^"]*">/, `<html lang="${lang}">`);
  out = out.replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`);
  out = setMeta(out, 'name', 'description', meta.description);
  out = setMeta(out, 'property', 'og:title', meta.title);
  out = setMeta(out, 'property', 'og:description', meta.description);
  out = setMeta(out, 'property', 'og:url', canonical);
  out = setMeta(out, 'property', 'og:image:alt', meta.imageAlt);
  out = setMeta(out, 'property', 'og:locale', meta.locale);
  out = setMeta(out, 'name', 'twitter:title', meta.title);
  out = setMeta(out, 'name', 'twitter:description', meta.description);
  out = out.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${canonical}$2`);
  return out;
}

function sitemap(lastmod) {
  const alts = HREFLANG.map(([code, href]) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${href}"/>`).join('\n');
  const urls = [
    [`${SITE}/`, alts],
    [`${SITE}/en/`, alts],
    [`${SITE}/fr/`, alts],
    [`${SITE}/it/`, alts],
  ].map(([loc, links]) => `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n${links}\n  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
}

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

try {
  const { renderPage } = await vite.ssrLoadModule('/src/entry-server.jsx');
  const template = readFileSync('dist/index.html', 'utf8');
  if (!template.includes('<div id="root"></div>')) {
    throw new Error('dist/index.html has no empty #root');
  }
  const stamped = template.replace(
    '</head>',
    '    <script>window.__HIRAYA_PRERENDER__=true</script>\n  </head>',
  );

  for (const lang of LANGS) {
    const body = renderPage(lang);
    if (!body.includes('Paradiesstrasse 2A')) throw new Error(`${lang}: prerender missed the address`);
    if (!body.includes('Chef Gher') && !body.includes('chef Gher')) throw new Error(`${lang}: prerender missed the chef story`);
    if (!body.includes('just-eat.ch') || !body.includes('ubereats.com')) throw new Error(`${lang}: prerender missed ordering links`);
    if (!body.includes('11:30')) throw new Error(`${lang}: prerender missed the hours`);
    if (!body.includes('id="faq"')) throw new Error(`${lang}: prerender missed the FAQ`);
    const notes = {
      de: ['Wir geben Ihnen gerne detaillierte Informationen', 'Fischdeklaration', 'Norwegen', 'Vietnam/Indien'],
      en: ['Please let us know about your allergies in advance', 'Fish declaration', 'Norway', 'Vietnam/India'],
      fr: ['allergènes possibles', 'Déclaration du poisson', 'Norvège', 'Vietnam/Inde'],
      it: ['possibili allergeni', 'Dichiarazione del pesce', 'Norvegia', 'Vietnam/India'],
    };
    for (const needle of notes[lang]) {
      if (!body.includes(needle)) throw new Error(`${lang}: prerender missed "${needle}"`);
    }
    const canonical = lang === 'de' ? `${SITE}/` : `${SITE}/${lang}/`;
    const page = applyHead(
      stamped.replace('<div id="root"></div>', `<div id="root">${body}</div>`),
      lang,
      canonical,
    );
    if (lang === 'de') {
      writeFileSync('dist/index.html', page);
      // /de/ is the same German page, canonicalised to the root so it is not a second index.
      mkdirSync('dist/de', { recursive: true });
      writeFileSync('dist/de/index.html', applyHead(
        stamped.replace('<div id="root"></div>', `<div id="root">${body}</div>`),
        'de',
        `${SITE}/`,
      ));
    } else {
      mkdirSync(`dist/${lang}`, { recursive: true });
      writeFileSync(`dist/${lang}/index.html`, page);
    }
  }

  const lastmod = new Date().toISOString().slice(0, 10);
  writeFileSync('dist/sitemap.xml', sitemap(lastmod));
  console.log(`prerendered ${LANGS.join(', ')} (lastmod ${lastmod})`);
} finally {
  await vite.close();
}
