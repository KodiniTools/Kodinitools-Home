// @vitest-environment happy-dom
/**
 * Dropzone im Hero: Box im SSR-Markup ohne Ergebnis, Hydration lässt die Seite stehen,
 * Dateien wählen bzw. ablegen zeigt Vorschläge aus den Karten, Fehlerfälle und Schließen.
 */
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HeroDropzone from '../../src/islands/dropzone/HeroDropzone.vue';
import { HOME_UI } from '../../src/i18n/home-ui';
import { TOOL_CATALOG } from '../../src/content/toolCatalog';
import type { DropTool } from '../../src/islands/dropzone/match';

const tools: DropTool[] = Object.entries(TOOL_CATALOG).flatMap(([key, e]) =>
  e.drop
    ? [
        {
          key,
          title: `Titel ${key}`,
          link: `https://kodinitools.com/${key}/`,
          icon: 'convert',
          svg: '',
          proc: e.processing,
          note: e.hybridNote?.de ?? '',
          action: e.drop.action.de,
          input: [...e.drop.input],
          serverInput: [...(e.drop.serverInput ?? [])],
          rank: e.drop.rank,
          multiRank: e.drop.multiRank,
        },
      ]
    : [],
);
const props = {
  lang: 'de' as const,
  texts: HOME_UI.de.dropzone,
  tools,
  procLabel: HOME_UI.de.procLabel,
};
const t = HOME_UI.de.dropzone;

const mounted: VueWrapper[] = [];
function mountZone() {
  const w = mount(HeroDropzone, { props, attachTo: document.body });
  mounted.push(w);
  return w;
}

/** Dateien in das Feld legen und change auslösen (Dauer: Zeitlimit des Lesers abwarten). */
async function pick(w: VueWrapper, files: File[]) {
  const input = w.get('input[type="file"]').element as HTMLInputElement;
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  await w.get('input[type="file"]').trigger('change');
  await flushPromises();
  await vi.advanceTimersByTimeAsync(4100);
  await flushPromises();
}
const f = (name: string, size = 2048, type = '') =>
  new File([new Uint8Array(size)], name, { type });

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount());
  document.body.innerHTML = '';
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('HeroDropzone – SSR und Hydration', () => {
  it('rendert nur die Box mit „Datei wählen“, kein Ergebnis', async () => {
    const html = await renderToString(createSSRApp({ render: () => h(HeroDropzone, props) }));
    expect(html).toContain('id="kdz-input"');
    expect(html).toContain(t.pick);
    expect(html).toContain(t.titleDesk);
    expect(html).not.toContain('kdz-panel');
    expect(html).not.toContain('kdz-veil');
  });

  it('lässt den Seiteninhalt bei der Hydration stehen', async () => {
    const ssr = await renderToString(createSSRApp({ render: () => h(HeroDropzone, props) }));
    document.body.innerHTML = `<div id="app"><p id="c">Inhalt</p><div id="island">${ssr}</div></div>`;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    createSSRApp({ render: () => h(HeroDropzone, props) }).mount('#island');
    await Promise.resolve();
    expect(document.getElementById('c')?.textContent).toBe('Inhalt');
    expect(warn.mock.calls.flat().join(' ')).not.toMatch(/mismatch/i);
  });
});

describe('HeroDropzone – Ergebnis', () => {
  it('eine MP3: drei Vorschläge mit Plakette, Rest aufklappbar, Hinweis „nichts hochgeladen“', async () => {
    const w = mountZone();
    await pick(w, [f('Interview.mp3', 4_404_019, 'audio/mpeg')]);
    expect(w.get('.kdz-file h2').text()).toBe('Interview.mp3');
    expect(w.get('.kdz-file .kdz-meta').text()).toBe('MP3 · 4,2 MB');
    expect(w.text()).toContain(t.local);
    const items = w.findAll('.kdz-item a');
    expect(items).toHaveLength(3);
    expect(items[0]?.attributes('href')).toBe('https://kodinitools.com/tools.audioConverter/');
    expect(items[0]?.text()).toContain('Hybrid');
    expect(items[1]?.text()).toContain('Im Browser');
    const more = w.get('.kdz-more');
    expect(more.attributes('aria-expanded')).toBe('false');
    await more.trigger('click');
    expect(w.findAll('.kdz-item').length).toBeGreaterThan(3);
    expect(w.get('.kdz-more').text()).toBe(t.less);
    expect(w.get('[role="status"]').text()).toMatch(/passende Tools gefunden/);
    expect(w.get('.kdz-foot').text()).toBe(t.foot);
  });

  it('HEIC: Server-Hinweis für HEIC beim Bildkonverter', async () => {
    const w = mountZone();
    await pick(w, [f('IMG_1.HEIC', 3000, 'image/heic')]);
    expect(w.findAll('.kdz-item')).toHaveLength(1);
    expect(w.get('.kdz-item-note').text()).toBe(
      'Für HEIC lädt das Tool die Datei auf unseren Server in Deutschland.',
    );
  });

  it('mehrere Dateien: Gruppen je Art und Liste ohne Tool', async () => {
    const w = mountZone();
    await pick(w, [f('a.mp3'), f('b.mp3'), f('cover.png', 2000, 'image/png'), f('x.docx')]);
    expect(w.get('.kdz-file h2').text()).toBe('4 Dateien');
    expect(w.get('.kdz-file .kdz-meta').text()).toMatch(/^2 Audio, 1 Bild · /);
    expect(w.findAll('.kdz-group h3').map((x) => x.text())).toEqual([
      'Für deine 2 Audiodateien',
      'Für dein Bild',
    ]);
    expect(w.get('.kdz-skipped').text()).toBe('Ohne passendes Tool: x.docx');
  });

  it('unbekanntes Format: Hinweis mit „Alle Tools ansehen“ und „Andere Datei wählen“', async () => {
    const w = mountZone();
    await pick(w, [f('Projekt.blend')]);
    expect(w.get('.kdz-file h2').text()).toBe(t.unknownTitle);
    expect(w.text()).toContain('„.blend“');
    expect(w.get('a.kdz-sec').attributes('href')).toBe('#tools');
    expect(w.get('label.kdz-sec').attributes('for')).toBe('kdz-input');
  });

  it('leere Datei: eigener Hinweis', async () => {
    const w = mountZone();
    await pick(w, [f('leer.mp3', 0, 'audio/mpeg')]);
    expect(w.get('.kdz-file h2').text()).toBe(t.emptyTitle);
  });

  it('Esc und Schließen-Knopf blenden das Ergebnis aus', async () => {
    const w = mountZone();
    await pick(w, [f('a.pdf', 100, 'application/pdf')]);
    expect(w.find('.kdz-panel').exists()).toBe(true);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await flushPromises();
    expect(w.find('.kdz-panel').exists()).toBe(false);
    await pick(w, [f('a.pdf', 100, 'application/pdf')]);
    await w.get('.kdz-close').trigger('click');
    expect(w.find('.kdz-panel').exists()).toBe(false);
  });

  it('Ziehen einer Datei über die Seite zeigt den Hinweis, Loslassen wertet aus', async () => {
    const w = mountZone();
    const dt = { types: ['Files'], files: [f('song.wav', 500, 'audio/wav')] };
    const ev = (type: string) => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(e, 'dataTransfer', { value: dt });
      return e;
    };
    window.dispatchEvent(ev('dragenter'));
    await flushPromises();
    expect(w.find('.kdz-veil').exists()).toBe(true);
    expect(w.classes()).toContain('is-over');
    window.dispatchEvent(ev('drop'));
    await flushPromises();
    await vi.advanceTimersByTimeAsync(4100);
    await flushPromises();
    expect(w.find('.kdz-veil').exists()).toBe(false);
    expect(w.get('.kdz-file h2').text()).toBe('song.wav');
  });

  it('ohne Dateien (z. B. Text gezogen) passiert nichts', async () => {
    const w = mountZone();
    const e = new Event('dragenter');
    Object.defineProperty(e, 'dataTransfer', { value: { types: ['text/plain'], files: [] } });
    window.dispatchEvent(e);
    await flushPromises();
    expect(w.find('.kdz-veil').exists()).toBe(false);
  });
});
