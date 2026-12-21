// Dropzone im Hero: Dateiart erkennen und passende Tools ordnen. Reine Funktionen ohne DOM,
// damit sie ohne Browser getestet werden können. Die Datei selbst wird hier nie gelesen.

import type { DropKindName } from '../../i18n/home-ui';
import type { HandoffTarget, ToolProcessing } from '../../content/toolCatalog';

export type DropKind = DropKindName;

/** Reihenfolge der Gruppen bei mehreren Dateiarten. */
export const KIND_ORDER: readonly DropKind[] = [
  'audio',
  'playlist',
  'image',
  'video',
  'pdf',
  'text',
];

const KIND_BY_EXT: Readonly<Record<string, DropKind>> = {
  mp3: 'audio',
  wav: 'audio',
  flac: 'audio',
  ogg: 'audio',
  oga: 'audio',
  m4a: 'audio',
  aac: 'audio',
  opus: 'audio',
  aiff: 'audio',
  aif: 'audio',
  wma: 'audio',
  weba: 'audio',
  m3u: 'playlist',
  m3u8: 'playlist',
  pls: 'playlist',
  xspf: 'playlist',
  jpg: 'image',
  jpeg: 'image',
  png: 'image',
  webp: 'image',
  gif: 'image',
  bmp: 'image',
  svg: 'image',
  avif: 'image',
  tif: 'image',
  tiff: 'image',
  heic: 'image',
  heif: 'image',
  mp4: 'video',
  webm: 'video',
  avi: 'video',
  mov: 'video',
  mkv: 'video',
  flv: 'video',
  wmv: 'video',
  ts: 'video',
  pdf: 'pdf',
  txt: 'text',
  md: 'text',
  markdown: 'text',
  html: 'text',
  htm: 'text',
};

/** Endung in Kleinbuchstaben ohne Punkt; leer, wenn der Name keine hat. */
export function extOf(name: string): string {
  const m = /\.([a-z0-9]{1,8})$/i.exec(name);
  return m ? (m[1] ?? '').toLowerCase() : '';
}

/**
 * Dateiart aus Endung, ersatzweise aus dem MIME-Typ. „.webm“ mit audio/* zählt als Audio.
 * null = unbekannt (kein Tool vorschlagen).
 */
export function kindOf(name: string, mime: string): DropKind | null {
  const ext = extOf(name);
  if (ext === 'webm' && mime.startsWith('audio/')) return 'audio';
  const byExt = KIND_BY_EXT[ext];
  if (byExt) return byExt;
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime === 'application/pdf') return 'pdf';
  if (mime === 'text/plain' || mime === 'text/markdown' || mime === 'text/html') return 'text';
  return null;
}

/** Tool, wie die Dropzone es vorschlägt (aus Karte + Katalog, je Sprache aufgelöst). */
export interface DropTool {
  key: string;
  title: string;
  link: string;
  /** Sprite-Icon (#mhi-…), wenn die Karte kein eigenes Bild hat. */
  icon: string;
  /** Eigenes Kartenbild aus dem Admin; leer = Sprite-Icon. */
  svg: string;
  proc: ToolProcessing;
  /** Hinweis zum Serveranteil (nur „hybrid“). */
  note: string;
  action: string;
  input: string[];
  serverInput: string[];
  rank: number;
  multiRank: number;
  /** Direkte Übergabe der Datei an das Tool (siehe handoff.ts); ohne Wert nur Link. */
  handoff?: HandoffTarget;
}

export interface DropFile {
  name: string;
  size: number;
  ext: string;
  kind: DropKind | null;
}

export interface DropSuggestion {
  tool: DropTool;
  /** Endung, für die das Tool den Server nutzt (Großbuchstaben), sonst leer. */
  serverExt: string;
}

export interface DropGroup {
  kind: DropKind;
  count: number;
  items: DropSuggestion[];
}

export interface DropResult {
  groups: DropGroup[];
  /** Dateien ohne passendes Tool (unbekannt, leer oder von keinem sichtbaren Tool angenommen). */
  skipped: DropFile[];
}

/**
 * Gruppiert die Dateien nach Art und ordnet die Tools je Gruppe: bei einer Datei nach rank,
 * bei mehreren nach multiRank. Ein Tool passt, wenn es mindestens eine Endung der Gruppe annimmt.
 */
export function suggest(files: readonly DropFile[], tools: readonly DropTool[]): DropResult {
  const byKind = new Map<DropKind, DropFile[]>();
  const skipped: DropFile[] = [];
  for (const f of files) {
    if (!f.kind || f.size === 0) skipped.push(f);
    else byKind.set(f.kind, [...(byKind.get(f.kind) ?? []), f]);
  }
  const groups: DropGroup[] = [];
  for (const kind of KIND_ORDER) {
    const group = byKind.get(kind);
    if (!group) continue;
    const exts = new Set(group.map((f) => f.ext));
    const multi = group.length > 1;
    const items = tools
      .filter((t) => t.input.some((e) => exts.has(e)))
      .sort((a, b) => (multi ? a.multiRank - b.multiRank : a.rank - b.rank))
      .map((tool) => {
        const srv = tool.serverInput.find((e) => exts.has(e));
        return { tool, serverExt: srv ? srv.toUpperCase() : '' };
      });
    if (items.length) groups.push({ kind, count: group.length, items });
    else skipped.push(...group.filter((f) => !skipped.includes(f)));
  }
  return { groups, skipped };
}

/** Dateien, die das Tool annimmt (nach Endung, nicht leer), in der gewählten Reihenfolge. */
export function acceptedBy<T extends { name: string; size: number }>(
  tool: Pick<DropTool, 'input'>,
  files: readonly T[],
): T[] {
  return files.filter((f) => f.size > 0 && tool.input.includes(extOf(f.name)));
}

/** Dateigröße mit passender Einheit (1 Nachkommastelle ab MB), Dezimalzeichen je Sprache. */
export function formatSize(bytes: number, lang: 'de' | 'en'): string {
  const fmt = (n: number, d: number) =>
    new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-US', {
      maximumFractionDigits: d,
      minimumFractionDigits: d,
    }).format(n);
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${fmt(bytes / 1024, 0)} KB`;
  if (bytes < 1024 ** 3) return `${fmt(bytes / 1024 ** 2, 1)} MB`;
  return `${fmt(bytes / 1024 ** 3, 1)} GB`;
}

/** Dauer als m:ss bzw. h:mm:ss. */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Ersetzt {name}-Platzhalter. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (all, k: string) => (k in values ? String(values[k]) : all));
}
