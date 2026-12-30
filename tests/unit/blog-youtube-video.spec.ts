/**
 * Blogartikel mit YouTube-Video (DE/EN): Video als Klick-Vorschau.
 * Ohne JavaScript bleibt der Link zu YouTube, vor dem Klick gibt es keine Drittanfrage.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const FILES: [string, string][] = [
  ['de/pdf-aus-bildern-erstellen', '462aLhEXXsw'],
  ['en/create-pdf-from-images', '462aLhEXXsw'],
  ['de/equalizer-19-aufnahme', 'FqiYN7FrBAI'],
  ['en/equalizer-19-recording', 'FqiYN7FrBAI'],
  ['de/visualizer-beat-drop-marker', 'uKuk91efjZ0'],
  ['en/visualizer-beat-drop-markers', 'uKuk91efjZ0'],
  ['de/audio-schneiden-online', '0kchQFbm6WY'],
  ['en/cut-audio-online', '0kchQFbm6WY'],
  ['de/alarmtool-eigener-alarmton', 'Mb5xO_0wPFs'],
  ['en/alarm-tool-custom-alarm-sound', 'Mb5xO_0wPFs'],
  ['de/visualizer-effekte', 'SAoA4aOVHco'],
  ['en/visualizer-effects', 'SAoA4aOVHco'],
  ['de/bildformat-waehlen', 'v-KeGEXcc1c'],
  ['en/choose-image-format', 'v-KeGEXcc1c'],
  ['de/farbextraktor-farbpalette', 'wWIvef0wdL0'],
  ['en/color-extractor-palette-generator', 'wWIvef0wdL0'],
  ['de/wiedergabeliste-erstellen', 's0JyfQJR3NA'],
  ['en/create-playlist-m3u', 's0JyfQJR3NA'],
  ['de/wasserzeichen-mehrere-bilder', 'vrbEBAMVb_w'],
  ['en/watermark-multiple-images', 'vrbEBAMVb_w'],
  ['de/texteditor-online', 'U91mAT-rZzM'],
  ['en/online-text-editor', 'U91mAT-rZzM'],
  ['de/jpg-zu-webp-konvertieren', '1chx34Z2Ajg'],
  ['en/jpg-to-webp-converter', '1chx34Z2Ajg'],
  ['de/fotocollage-erstellen', 'xKDnjQCnBz0'],
  ['en/photo-collage-free-online', 'xKDnjQCnBz0'],
  ['de/audiodatei-format-aendern', 'vachtkHxoKc'],
  ['en/change-audio-file-format', 'vachtkHxoKc'],
  ['de/mp3-dateien-zusammenfuegen', 'vCAKhgke3p0'],
  ['en/merge-mp3-files', 'vCAKhgke3p0'],
];
// Artikel, die neben dem Video weitere Abbildungen zeigen: Nur das erste Bild wurde
// durch das Video ersetzt, die übrigen Screenshots bleiben als blog-demo stehen.
const WITH_MORE_IMAGES = new Set([
  'de/visualizer-effekte',
  'en/visualizer-effects',
  'de/farbextraktor-farbpalette',
  'en/color-extractor-palette-generator',
]);
const read = (f: string) => readFileSync(resolve(__dirname, `../../src/content/blog/${f}.html`), 'utf8');

describe('Blog-Videos', () => {
  it.each(FILES)('%s bettet das Video ohne Vorab-Anfrage ein', (f, id) => {
    const html = read(f);
    expect(html).toContain(`data-youtube-id="${id}"`);
    expect(html).toContain(`href="https://youtu.be/${id}"`);
    expect(html).not.toContain('<iframe');
    if (WITH_MORE_IMAGES.has(f)) {
      // Das Video steht vor allen übrigen Abbildungen (an der Stelle des ersten Bildes).
      expect(html.indexOf('class="blog-video"')).toBeLessThan(html.indexOf('class="blog-demo"'));
    } else {
      expect(html).not.toContain('class="blog-demo"');
    }
  });

  it('der Layout-Code lädt nur youtube-nocookie.com nach dem Klick', () => {
    const layout = readFileSync(resolve(__dirname, '../../src/layouts/BlogArticleLayout.astro'), 'utf8');
    expect(layout).toContain('https://www.youtube-nocookie.com/embed/${id}');
    expect(layout).toContain("event.preventDefault()");
  });
});
