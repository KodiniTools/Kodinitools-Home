/**
 * Der Hilfe-Chat (Kodini) wird über den SSI-Footer in alle Tools geladen. Der Website-Deploy
 * kopiert public/partials/footer.html auf den Server; fehlt die Zeile hier, verschwindet der
 * Bot nach jedem Deploy aus allen Tools.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('SSI-Footer: Hilfe-Chat', () => {
  const html = readFileSync(resolve('public/partials/footer.html'), 'utf-8');

  it('lädt das Chat-Widget genau einmal, mit Markierung für deploy/footer-widget.sh', () => {
    const tags = html.match(/<script[^>]*\/chat-widget\/kodini-chat\.js[^>]*><\/script>/g) ?? [];
    expect(tags).toHaveLength(1);
    expect(tags[0]).toMatch(/src="\/chat-widget\/kodini-chat\.js\?v=[0-9a-f]{10}"/);
    expect(tags[0]).toContain('data-api="/chat-api"');
    expect(tags[0]).toContain('data-tool="auto"');
    expect(tags[0]).toContain(' defer');
    expect(html).toContain('<!-- KodiniTools Hilfe-Chat (Kodini) -->');
  });
});
