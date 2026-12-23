// Ohne astro:content, damit Vitest die Erkennung direkt prüfen kann.

/** Erkennt eingebettete YouTube-Videos (Muster `.blog-video` mit `data-youtube-id`). */
export const hasYoutubeVideo = (body: string | undefined): boolean =>
  /\bdata-youtube-id="[^"]+"/.test(body ?? '');
