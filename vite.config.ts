import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import en from './src/i18n/en.json' with { type: 'json' };
import { PAGES, SITE } from './src/tools.ts';

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function head(html: string, title: string, summary: string, path: string | null) {
  const [name, text] = [escapeHtml(title), escapeHtml(summary)];
  const tags = [
    `<meta name="description" content="${text}">`,
    ...(path === null
      ? ['<meta name="robots" content="noindex">']
      : [
          `<link rel="canonical" href="${SITE}${path}">`,
          `<meta property="og:title" content="${name}">`,
          `<meta property="og:description" content="${text}">`,
          `<meta property="og:url" content="${SITE}${path}">`,
          '<meta property="og:type" content="website">',
        ]),
  ];
  return html.replace(/<title>.*<\/title>/, `<title>${name}</title>`).replace('<!--page-->', tags.join('\n'));
}

/** Writes one HTML file per page, so each tool has its own address, title and search result. */
const pages = (): Plugin => ({
  name: 'lootglint-pages',
  enforce: 'post',
  generateBundle(_, bundle) {
    const index = bundle['index.html'];
    if (index?.type !== 'asset') return;
    const html = String(index.source);
    for (const p of PAGES) {
      const title = p.id === 'about' ? en[p.title] : `${en[p.title]} | ${en['site.name']}`;
      const source = head(html, title, en[p.summary], p.path);
      if (p.path === '/') index.source = source;
      else this.emitFile({ type: 'asset', fileName: `${p.path.slice(1)}.html`, source });
    }
    this.emitFile({
      type: 'asset',
      fileName: '404.html',
      source: head(html, en['notFound.title'], en['notFound.text'], null),
    });
    const urls = PAGES.map((p) => `<url><loc>${SITE}${p.path}</loc></url>`).join('');
    this.emitFile({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
    });
    this.emitFile({
      type: 'asset',
      fileName: 'robots.txt',
      source: `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`,
    });
  },
});

/** `--mode preview` packs everything into one HTML file for sharing a preview. */
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'preview' ? [viteSingleFile()] : [pages()])],
  build: { outDir: mode === 'preview' ? 'dist-preview' : 'dist' },
}));
