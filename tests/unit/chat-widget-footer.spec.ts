/**
 * Der Hilfe-Chat (Kodini) wird über den SSI-Footer in alle Tools geladen. Der Website-Deploy
 * kopiert public/partials/footer.html auf den Server; fehlt die Zeile hier, verschwindet der
 * Bot nach jedem Deploy aus allen Tools.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { chatWidgetSrc } from '../../src/content/chatWidget';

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

describe('Startseite: Hilfe-Chat', () => {
  it('nimmt Skript und Version aus dem SSI-Footer', () => {
    const footer = readFileSync(resolve('public/partials/footer.html'), 'utf-8');
    expect(chatWidgetSrc()).toMatch(/^\/chat-widget\/kodini-chat\.js\?v=[0-9a-f]{10}$/);
    expect(footer).toContain(`src="${chatWidgetSrc()}"`);
    expect(() => chatWidgetSrc('<footer></footer>')).toThrow('Chat-Skript fehlt');
  });

  it('ist im gemeinsamen Layout von / und /en/ eingebunden, ohne Tool-Zuordnung', () => {
    expect(readFileSync(resolve('src/layouts/HomeLayout.astro'), 'utf-8')).toMatch(
      /<ChatWidget \/>\s*<\/body>/,
    );
    const widget = readFileSync(resolve('src/components/ChatWidget.astro'), 'utf-8');
    expect(widget).toContain('data-api="/chat-api"');
    expect(widget).not.toContain('data-tool=');
  });
});
