/**
 * Direkte Übergabe von Dateien aus der Dropzone an ein Tool (gleiche Origin kodinitools.com).
 *
 * Die Startseite legt die Dateien in einer IndexedDB ab, die das Ziel-Tool schon liest, und
 * öffnet es mit `?source=startseite`. Das Tool übernimmt die Einträge und leert den Speicher.
 * Nichts wird hochgeladen.
 *
 * Kanäle (Datensatz je Datei: { name, blob, mimeType, source, sharedAt }):
 * - „audio“: `kodinitools-shared-files` / `audio-files`. Bestehender Kanal der Audio-Tools
 *   (Audio-Konverter, Audio-Normalizer, Audio-Schneider …), dort `?source=<tool>`.
 * - „files“: `kodinitools-handoff` / `files`. Neuer Kanal für andere Dateien (zuerst Bildkonverter).
 *
 * Wie die Audio-Tools leert die Startseite den Speicher vor dem Schreiben (eine Übergabe zur Zeit).
 * Schlägt das Schreiben fehl (IndexedDB gesperrt, Speicher voll, Zeitüberschreitung), öffnet die
 * Dropzone das Tool über den normalen Link; dort wird die Datei neu gewählt.
 */

/** Kennung der Startseite im Feld `source` und im Query-Parameter. */
export const HANDOFF_SOURCE = 'startseite';

import type { HandoffChannel, HandoffTarget } from '../../content/toolCatalog';

export type { HandoffChannel, HandoffTarget };

export const HANDOFF_DBS: Readonly<Record<HandoffChannel, { db: string; store: string }>> = {
  audio: { db: 'kodinitools-shared-files', store: 'audio-files' },
  files: { db: 'kodinitools-handoff', store: 'files' },
};

/** Version wie in den Tool-Repos; ein höherer Wert würde dort `VersionError` auslösen. */
const DB_VERSION = 1;

/** Längste Wartezeit auf IndexedDB, danach normaler Link. */
export const HANDOFF_TIMEOUT_MS = 4000;

/** Link zum Tool mit Übergabe-Parameter; Unterseite je nach Anzahl der Dateien. */
export function handoffUrl(
  link: string,
  target: HandoffTarget,
  count: number,
  base: string,
): string {
  const url = new URL(link, base);
  const sub = count > 1 ? target.many : target.one;
  if (sub) url.pathname = `${url.pathname.replace(/\/+$/, '')}/${sub.replace(/^\/+/, '')}`;
  url.searchParams.set('source', HANDOFF_SOURCE);
  return url.toString();
}

function openDb(factory: IDBFactory, channel: HandoffChannel): Promise<IDBDatabase> {
  const { db, store } = HANDOFF_DBS[channel];
  return new Promise((resolve, reject) => {
    const req = factory.open(db, DB_VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(store)) {
        req.result.createObjectStore(store, { keyPath: 'id', autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('indexedDB.open failed'));
    req.onblocked = () => reject(new Error('indexedDB.open blocked'));
  });
}

/**
 * Leert den Kanal und legt die Dateien ab. Wirft bei jedem Fehler; der Aufrufer fällt dann auf
 * den normalen Link zurück.
 */
export async function writeHandoff(
  files: readonly File[],
  channel: HandoffChannel,
  factory: IDBFactory = indexedDB,
  now: number = Date.now(),
): Promise<void> {
  if (!files.length) throw new Error('no files');
  const { store } = HANDOFF_DBS[channel];
  const db = await openDb(factory, channel);
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      const os = tx.objectStore(store);
      os.clear();
      for (const file of files) {
        os.put({
          name: file.name,
          blob: file,
          mimeType: file.type,
          source: HANDOFF_SOURCE,
          sharedAt: now,
        });
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('transaction failed'));
      tx.onabort = () => reject(tx.error ?? new Error('transaction aborted'));
    });
  } finally {
    db.close();
  }
}

/** `writeHandoff` mit Zeitlimit. */
export function writeHandoffWithTimeout(
  files: readonly File[],
  channel: HandoffChannel,
  ms: number = HANDOFF_TIMEOUT_MS,
  factory?: IDBFactory,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('handoff timeout')), ms);
    writeHandoff(files, channel, factory).then(
      () => {
        clearTimeout(timer);
        resolve();
      },
      (err: unknown) => {
        clearTimeout(timer);
        reject(err instanceof Error ? err : new Error(String(err)));
      },
    );
  });
}

/** Seitenwechsel zum Tool (eigene Funktion, damit Tests ihn ersetzen können). */
export function openUrl(url: string): void {
  window.location.assign(url);
}
