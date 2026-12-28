import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** Adresse des Chat-Skripts samt Version, so wie sie im SSI-Footer der Tools steht. */
export function chatWidgetSrc(
  footerHtml = readFileSync(resolve('public/partials/footer.html'), 'utf-8'),
): string {
  const src = footerHtml.match(/src="(\/chat-widget\/kodini-chat\.js[^"]*)"/)?.[1];
  if (!src) throw new Error('Chat-Skript fehlt in public/partials/footer.html');
  return src;
}
