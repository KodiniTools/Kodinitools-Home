/**
 * Übergabe-Modul der Dropzone: Datensätze im Format der Tool-Repos, Leeren vor dem Schreiben,
 * Link mit ?source=startseite und Unterseite je Anzahl, Fehler bei leerer Liste.
 */
import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import {
  HANDOFF_DBS,
  HANDOFF_SOURCE,
  handoffUrl,
  writeHandoff,
  writeHandoffWithTimeout,
} from '../../src/islands/dropzone/handoff';
import { acceptedBy } from '../../src/islands/dropzone/match';
import { TOOL_CATALOG } from '../../src/content/toolCatalog';

/** Alle Einträge eines Kanals so lesen, wie es ein Tool tut. */
function readAll(factory: IDBFactory, channel: 'audio' | 'files'): Promise<unknown[]> {
  const { db, store } = HANDOFF_DBS[channel];
  return new Promise((resolve, reject) => {
    const req = factory.open(db, 1);
    req.onsuccess = () => {
      const tx = req.result.transaction(store, 'readonly');
      const all = tx.objectStore(store).getAll();
      all.onsuccess = () => {
        req.result.close();
        resolve(all.result);
      };
      all.onerror = () => reject(all.error);
    };
    req.onerror = () => reject(req.error);
  });
}

const file = (name: string, type: string) => new File([new Uint8Array([1, 2, 3])], name, { type });

describe('handoffUrl', () => {
  const base = 'https://kodinitools.com/';
  it('hängt ?source=startseite an den Karten-Link', () => {
    expect(
      handoffUrl('https://kodinitools.com/audiokonverter/', { channel: 'audio' }, 1, base),
    ).toBe('https://kodinitools.com/audiokonverter/?source=startseite');
  });
  it('wählt die Unterseite nach Anzahl und behält vorhandene Parameter', () => {
    const t = { channel: 'files' as const, one: 'editor', many: 'batch' };
    expect(handoffUrl('https://kodinitools.com/bildkonverter/?lang=en#x', t, 1, base)).toBe(
      'https://kodinitools.com/bildkonverter/editor?lang=en&source=startseite#x',
    );
    expect(handoffUrl('https://kodinitools.com/bildkonverter', t, 3, base)).toBe(
      'https://kodinitools.com/bildkonverter/batch?source=startseite',
    );
  });
  it('löst relative Links gegen die Seite auf', () => {
    expect(handoffUrl('/audionormalisierer/', { channel: 'audio' }, 2, base)).toBe(
      'https://kodinitools.com/audionormalisierer/?source=startseite',
    );
  });
});

describe('writeHandoff', () => {
  it('schreibt Datensätze im Format der Audio-Tools und leert vorher den Kanal', async () => {
    const factory = new IDBFactory();
    await writeHandoff([file('alt.mp3', 'audio/mpeg')], 'audio', factory, 1);
    await writeHandoff(
      [file('a.mp3', 'audio/mpeg'), file('b.wav', 'audio/wav')],
      'audio',
      factory,
      42,
    );
    const rows = (await readAll(factory, 'audio')) as Record<string, unknown>[];
    expect(rows.map((r) => r.name)).toEqual(['a.mp3', 'b.wav']);
    for (const r of rows) {
      expect(r.source).toBe(HANDOFF_SOURCE);
      expect(r.sharedAt).toBe(42);
      expect(r.blob).toBeInstanceOf(Blob);
      expect(typeof r.id).toBe('number');
    }
    expect(rows[0]?.mimeType).toBe('audio/mpeg');
  });

  it('Kanal „files“ liegt in eigener Datenbank und berührt den Audio-Kanal nicht', async () => {
    const factory = new IDBFactory();
    await writeHandoff([file('a.mp3', 'audio/mpeg')], 'audio', factory);
    await writeHandoff([file('p.png', 'image/png')], 'files', factory);
    expect(((await readAll(factory, 'audio')) as { name: string }[]).map((r) => r.name)).toEqual([
      'a.mp3',
    ]);
    expect(((await readAll(factory, 'files')) as { name: string }[]).map((r) => r.name)).toEqual([
      'p.png',
    ]);
  });

  it('wirft bei leerer Liste (Aufrufer nimmt dann den normalen Link)', async () => {
    await expect(writeHandoff([], 'audio', new IDBFactory())).rejects.toThrow();
    await expect(writeHandoffWithTimeout([], 'files', 1000, new IDBFactory())).rejects.toThrow();
  });

  it('bricht nach dem Zeitlimit ab', async () => {
    const hanging = { open: () => ({}) } as unknown as IDBFactory;
    await expect(
      writeHandoffWithTimeout([file('a.mp3', '')], 'audio', 10, hanging),
    ).rejects.toThrow(/timeout/);
  });
});

describe('Katalog', () => {
  it('Übergabe nur bei Tools mit Eingang, Bildkonverter mit Editor/Stapel, Audio-Schneider eine Datei', () => {
    const withHandoff = Object.entries(TOOL_CATALOG)
      .filter(([, e]) => e.drop?.handoff)
      .map(([k, e]) => [k, e.drop?.handoff]);
    expect(withHandoff).toEqual([
      ['tools.audioConverter', { channel: 'audio' }],
      ['tools.audioEqualizer', { channel: 'audio' }],
      ['tools.audioNormalizer', { channel: 'audio' }],
      ['tools.audioCutter', { channel: 'audio', max: 1 }],
      ['imageTools.imageConverter', { channel: 'files', one: 'editor', many: 'batch' }],
    ]);
  });

  it('acceptedBy gibt nur Dateien mit angenommener Endung weiter', () => {
    const files = [
      { name: 'a.MP3', size: 1 },
      { name: 'b.png', size: 1 },
      { name: 'leer.wav', size: 0 },
    ];
    expect(acceptedBy({ input: ['mp3', 'wav'] }, files).map((f) => f.name)).toEqual(['a.MP3']);
  });
});
