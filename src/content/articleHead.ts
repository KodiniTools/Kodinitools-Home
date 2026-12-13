// Trennt den Kopf eines Blog-Artikels (Titel <h1> und Zeile .blog-meta) vom Rumpf,
// damit das Artikel-Layout den Kopf als Metallplatte und den Rumpf als Bildschirm-Modul
// der Konsole zeichnen kann. Die Artikel-Dateien bleiben unverändert.

export type ArticleParts = {
  /** <h1> plus direkt folgende <div class="blog-meta">; leer, wenn der Artikel anders beginnt. */
  head: string;
  /** Restlicher HTML-Rumpf (bei leerem Kopf der vollständige Rumpf). */
  body: string;
};

const HEAD = /^\s*(<h1[\s>][\s\S]*?<\/h1>\s*<div class="blog-meta">[\s\S]*?<\/div>)/;

/**
 * Teilt den Artikel-HTML in Kopf und Rumpf.
 * @param html  HTML-Rumpf aus src/content/blog/<lang>/<slug>.html (ohne Frontmatter)
 */
export function splitArticleHead(html: string): ArticleParts {
  const match = HEAD.exec(html);
  if (!match?.[1]) return { head: '', body: html };
  return { head: match[1], body: html.slice(match[0].length).replace(/^\s+/, '') };
}
