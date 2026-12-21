/**
 * Dropzone im Hero: Dateiart erkennen, Tools je Gruppe ordnen, Größen und Dauer formatieren.
 * Dazu die Katalogdaten (Feld drop) gegen die echten Karten beider Sprachen.
 */
import { describe, expect, it } from 'vitest';
import { TOOL_CATALOG } from '../../src/content/toolCatalog';
import {
  extOf,
  fill,
  formatDuration,
  formatSize,
  kindOf,
  suggest,
  type DropFile,
  type DropTool,
} from '../../src/islands/dropzone/match';

/** Tools wie ModernHome.astro sie aus Katalog + Karten baut (Titel = Schlüssel). */
const TOOLS: DropTool[] = Object.entries(TOOL_CATALOG).flatMap(([key, e]) =>
  e.drop
    ? [
        {
          key,
          title: key,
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

const file = (name: string, size = 1000, mime = ''): DropFile => ({
  name,
  size,
  ext: extOf(name),
  kind: kindOf(name, mime),
});
const keys = (r: ReturnType<typeof suggest>, i = 0) =>
  r.groups[i]?.items.map((x) => x.tool.key) ?? [];

describe('extOf / kindOf', () => {
  it('liest die Endung in Kleinbuchstaben', () => {
    expect(extOf('IMG_2048.HEIC')).toBe('heic');
    expect(extOf('archiv.tar.gz')).toBe('gz');
    expect(extOf('ohne-endung')).toBe('');
  });

  it('erkennt die Art aus der Endung, sonst aus dem MIME-Typ', () => {
    expect(kindOf('a.mp3', '')).toBe('audio');
    expect(kindOf('a.M3U', '')).toBe('playlist');
    expect(kindOf('a.mov', 'video/quicktime')).toBe('video');
    expect(kindOf('aufnahme', 'audio/mpeg')).toBe('audio');
    expect(kindOf('scan', 'application/pdf')).toBe('pdf');
    expect(kindOf('Notizen.docx', '')).toBeNull();
    expect(kindOf('Projekt.blend', 'application/octet-stream')).toBeNull();
  });

  it('WebM zählt als Video, mit audio/* als Audio', () => {
    expect(kindOf('clip.webm', 'video/webm')).toBe('video');
    expect(kindOf('ton.webm', 'audio/webm')).toBe('audio');
  });
});

describe('suggest', () => {
  it('eine MP3: Audio-Konverter, Audio-Normalizer, Audio-Schneider zuerst', () => {
    const r = suggest([file('song.mp3')], TOOLS);
    expect(r.groups.map((g) => g.kind)).toEqual(['audio']);
    expect(keys(r).slice(0, 3)).toEqual([
      'tools.audioConverter',
      'tools.audioNormalizer',
      'tools.audioCutter',
    ]);
    // MP3-Konverter nimmt keine MP3 an (Umwandlung in MP3).
    expect(keys(r)).not.toContain('tools.mp3Converter');
    expect(r.skipped).toEqual([]);
  });

  it('mehrere Audiodateien: Stapel-Tools zuerst', () => {
    const r = suggest([file('a.mp3'), file('b.mp3')], TOOLS);
    expect(r.groups[0]?.count).toBe(2);
    expect(keys(r).slice(0, 2)).toEqual(['tools.playlistToWebm', 'tools.audioConverter']);
  });

  it('HEIC: nur Bildkonverter, mit Server-Hinweis für HEIC', () => {
    const r = suggest([file('IMG.HEIC')], TOOLS);
    expect(keys(r)).toEqual(['imageTools.imageConverter']);
    expect(r.groups[0]?.items[0]?.serverExt).toBe('HEIC');
  });

  it('JPG: kein Server-Hinweis beim Bildkonverter', () => {
    const r = suggest([file('foto.jpg')], TOOLS);
    expect(keys(r)[0]).toBe('imageTools.imageConverter');
    expect(r.groups[0]?.items[0]?.serverExt).toBe('');
  });

  it('gemischte Dateien: Gruppen in fester Reihenfolge, Unbekanntes und Leeres übersprungen', () => {
    const r = suggest(
      [
        file('cover.png'),
        file('t1.mp3'),
        file('liste.m3u'),
        file('notiz.docx'),
        file('leer.wav', 0),
      ],
      TOOLS,
    );
    expect(r.groups.map((g) => g.kind)).toEqual(['audio', 'playlist', 'image']);
    expect(keys(r, 1)).toEqual(['tools.playlistGenerator']);
    expect(r.skipped.map((f) => f.name)).toEqual(['notiz.docx', 'leer.wav']);
  });

  it('ohne passendes Tool: keine Gruppe, Datei übersprungen', () => {
    const r = suggest([file('Projekt.blend')], TOOLS);
    expect(r.groups).toEqual([]);
    expect(r.skipped).toHaveLength(1);
  });

  it('ausgeblendete Karte (nicht in der Liste) wird nicht vorgeschlagen', () => {
    const visible = TOOLS.filter((t) => t.key !== 'diverseTools.videoConverter');
    const r = suggest([file('clip.mov')], visible);
    expect(r.groups).toEqual([]);
    expect(r.skipped.map((f) => f.name)).toEqual(['clip.mov']);
  });
});

describe('Formatierung', () => {
  it('Größe je Sprache', () => {
    expect(formatSize(512, 'de')).toBe('512 B');
    expect(formatSize(80_000, 'de')).toBe('78 KB');
    expect(formatSize(4_404_019, 'de')).toBe('4,2 MB');
    expect(formatSize(4_404_019, 'en')).toBe('4.2 MB');
    expect(formatSize(5 * 1024 ** 3, 'en')).toBe('5.0 GB');
  });

  it('Dauer m:ss und h:mm:ss', () => {
    expect(formatDuration(5)).toBe('0:05');
    expect(formatDuration(1872)).toBe('31:12');
    expect(formatDuration(3725)).toBe('1:02:05');
  });

  it('fill ersetzt bekannte Platzhalter und lässt andere stehen', () => {
    expect(fill('{n} Dateien, {x}', { n: 3 })).toBe('3 Dateien, {x}');
  });
});

describe('Katalog: Feld drop', () => {
  const entries = Object.entries(TOOL_CATALOG);

  it('Endungen klein, ohne Punkt, bekannt; Server-Endungen sind angenommene Endungen', () => {
    for (const [key, e] of entries) {
      if (!e.drop) continue;
      expect(e.drop.input.length, key).toBeGreaterThan(0);
      for (const ext of e.drop.input) {
        expect(ext, key).toMatch(/^[a-z0-9]+$/);
        expect(kindOf(`x.${ext}`, ''), `${key} ${ext}`).not.toBeNull();
      }
      for (const ext of e.drop.serverInput ?? []) expect(e.drop.input, key).toContain(ext);
      expect(e.drop.action.de.length, key).toBeGreaterThan(3);
      expect(e.drop.action.en.length, key).toBeGreaterThan(3);
    }
  });

  it('Server-Endungen nur bei Hybrid-Tools', () => {
    for (const [key, e] of entries) {
      if (e.drop?.serverInput) expect(e.processing, key).toBe('hybrid');
    }
  });

  it('Ränge sind je Dateiart eindeutig', () => {
    for (const ext of ['mp3', 'wav', 'jpg', 'png']) {
      const tools = TOOLS.filter((t) => t.input.includes(ext));
      expect(new Set(tools.map((t) => t.rank)).size, ext).toBe(tools.length);
      expect(new Set(tools.map((t) => t.multiRank)).size, ext).toBe(tools.length);
    }
  });

  it('Radio-Player und Alarmtool nehmen keine Mediendatei an', () => {
    expect(TOOL_CATALOG['tools.modernPlayer']?.drop).toBeUndefined();
    expect(TOOL_CATALOG['tools.alarmTool']?.drop).toBeUndefined();
  });
});
