// Tool-Katalog der Startseite: zusätzliche Daten je Karte, die nicht in den Locales
// stehen (Verarbeitung inkl. „Hybrid“, Dateiformate, Suchbegriffe) und die
// Workflow-Ketten. Titel, Beschreibung und Link bleiben in src/locales/*.json
// (Single Source of Truth, Admin-editierbar); der Katalog verweist über den
// i18n-Schlüssel der Karte darauf, z. B. „tools.audioConverter“.
//
// Neue Karte? Hier eintragen – tests/unit/tool-catalog.spec.ts schlägt sonst fehl.

import type { Lang } from '../i18n/lang';

/** Wo die Dateien verarbeitet werden. „hybrid“: Browser, mit Server für einzelne Funktionen. */
export type ToolProcessing = 'browser' | 'server' | 'hybrid';

/** IndexedDB-Kanal der direkten Übergabe (siehe src/islands/dropzone/handoff.ts). */
export type HandoffChannel = 'audio' | 'files';

/** Direkte Übergabe aus der Dropzone: nur für Tools, die `?source=startseite` lesen. */
export interface HandoffTarget {
  channel: HandoffChannel;
  /** Unterseite relativ zum Karten-Link bei einer Datei, z. B. „editor“. */
  one?: string;
  /** Unterseite relativ zum Karten-Link bei mehreren Dateien, z. B. „batch“. */
  many?: string;
  /** Höchstzahl übergebener Dateien, wenn das Tool nur eine öffnen kann; ohne Wert alle. */
  max?: number;
}

/**
 * Dropzone im Hero: welche Dateien das Tool annimmt und an welcher Stelle es vorgeschlagen wird.
 * Endungen aus dem Dateiauswahl-Feld (accept) des Tool-Repos, nur was das Tool auch verarbeitet.
 */
export interface ToolDrop {
  /** Angenommene Endungen (Kleinbuchstaben, ohne Punkt). */
  input: readonly string[];
  /** Endungen, die das Tool auf unserem Server umwandelt (Hinweis im Vorschlag). */
  serverInput?: readonly string[];
  /** Rang bei einer Datei (1 = zuerst). */
  rank: number;
  /** Rang bei mehreren Dateien derselben Art (Stapel-Tools zuerst). */
  multiRank: number;
  /** Was das Tool mit der Datei macht, kurz und mit Verb. */
  action: Record<Lang, string>;
  /** Datei direkt übergeben; ohne Wert öffnet der Link das Tool und die Datei wird neu gewählt. */
  handoff?: HandoffTarget;
}

export interface ToolCatalogEntry {
  processing: ToolProcessing;
  /** Nur bei „hybrid“: kurzer Satz, was auf dem Server läuft (je Sprache). */
  hybridNote?: Record<Lang, string>;
  /** Dateiendungen in Kleinbuchstaben, ohne Punkt. */
  formats: readonly string[];
  /** Anwendungsfälle und Suchbegriffe je Sprache, Kleinbuchstaben. */
  keywords: Record<Lang, readonly string[]>;
  /** Vorschlag in der Dropzone; ohne Wert schlägt die Dropzone das Tool nicht vor. */
  drop?: ToolDrop;
}

const AUDIO = ['mp3', 'wav', 'flac', 'ogg', 'm4a', 'aac'] as const;
const IMAGE = ['jpg', 'jpeg', 'png', 'webp', 'gif'] as const;

export const TOOL_CATALOG: Readonly<Record<string, ToolCatalogEntry>> = {
  'tools.audioConverter': {
    processing: 'hybrid',
    hybridNote: {
      de: 'Läuft im Browser; große Dateien und einige Formate werden auf unserem Server in Deutschland umgewandelt.',
      en: 'Runs in the browser; large files and some formats are converted on our server in Germany.',
    },
    formats: ['mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a'],
    keywords: {
      de: ['umwandeln', 'konvertieren', 'format ändern', 'wav in mp3', 'mp3 in wav', 'flac'],
      en: ['convert', 'change format', 'wav to mp3', 'mp3 to wav', 'flac'],
    },
    drop: {
      input: ['mp3', 'wav', 'flac', 'ogg', 'aac', 'm4a', 'opus', 'aiff', 'aif', 'wma', 'weba'],
      rank: 1,
      multiRank: 2,
      action: {
        de: 'Format umwandeln, auch mehrere auf einmal',
        en: 'Convert the format, several at once',
      },
      handoff: { channel: 'audio' },
    },
  },
  'tools.audioEqualizer': {
    processing: 'browser',
    formats: ['mp3', 'wav', 'webm'],
    keywords: {
      de: ['equalizer', 'klang', 'bass', 'höhen', 'kompressor', 'aufnahme', 'presets'],
      en: ['equalizer', 'sound', 'bass', 'treble', 'compressor', 'recording', 'presets'],
    },
    drop: {
      input: ['mp3', 'wav', 'flac', 'ogg', 'm4a'],
      rank: 6,
      multiRank: 9,
      action: {
        de: 'Klang mit 19 Bändern anpassen und aufnehmen',
        en: 'Shape the sound with 19 bands and record it',
      },
      handoff: { channel: 'audio' },
    },
  },
  'tools.musicPlayer': {
    processing: 'browser',
    formats: ['mp3', 'wav', 'flac', 'm4a', 'ogg'],
    keywords: {
      de: ['musik abspielen', 'player', 'playlist', 'shuffle', 'visualizer'],
      en: ['play music', 'player', 'playlist', 'shuffle', 'visualizer'],
    },
    drop: {
      input: ['mp3', 'wav', 'flac', 'm4a', 'ogg'],
      rank: 8,
      multiRank: 5,
      action: { de: 'Abspielen', en: 'Play' },
    },
  },
  'tools.audioVisualizer': {
    processing: 'hybrid',
    hybridNote: {
      de: 'Die Darstellung läuft im Browser; der Video-Export kann auf unserem Server in Deutschland erfolgen.',
      en: 'The display runs in the browser; video export can run on our server in Germany.',
    },
    formats: ['mp3', 'wav', 'mp4', 'webm'],
    keywords: {
      de: [
        'musikvideo',
        'tiktok',
        'instagram reels',
        'youtube',
        'wellenform',
        'video aus audio',
        'podcast video',
      ],
      en: [
        'music video',
        'tiktok',
        'instagram reels',
        'youtube',
        'waveform',
        'audio to video',
        'podcast video',
      ],
    },
    drop: {
      input: AUDIO,
      rank: 4,
      multiRank: 8,
      action: { de: 'Video zur Musik erstellen', en: 'Create a video for your music' },
    },
  },
  'tools.mp3Converter': {
    // Umwandlung nur auf dem Server (MP3-Konverter backend/server.js); Ausgabe MP3 oder AAC (.m4a)
    processing: 'server',
    formats: ['mp3', 'wav', 'flac', 'ogg', 'm4a', 'aac'],
    keywords: {
      de: ['mp3 erstellen', 'in mp3 umwandeln', 'podcast', 'hörbuch', 'komprimieren'],
      en: ['make mp3', 'convert to mp3', 'podcast', 'audiobook', 'compress'],
    },
    drop: {
      input: ['wav', 'flac', 'ogg', 'm4a', 'aac'],
      rank: 5,
      multiRank: 4,
      action: { de: 'In MP3 umwandeln', en: 'Convert to MP3' },
    },
  },
  'tools.interactiveEqualizer': {
    processing: 'browser',
    formats: ['mp3', 'wav', 'flac', 'ogg'],
    keywords: {
      de: ['equalizer', 'klang anpassen', 'bass', 'höhen', 'echtzeit', 'presets'],
      en: ['equalizer', 'adjust sound', 'bass', 'treble', 'real time', 'presets'],
    },
    drop: {
      input: ['mp3', 'wav', 'flac', 'ogg'],
      rank: 7,
      multiRank: 10,
      action: { de: 'Klang in Echtzeit anpassen', en: 'Adjust the sound in real time' },
    },
  },
  'tools.modernPlayer': {
    processing: 'browser',
    formats: ['mp3', 'wav', 'flac', 'm4a', 'ogg'],
    keywords: {
      de: ['musik abspielen', 'player', 'radio', 'playlist'],
      en: ['play music', 'player', 'radio', 'playlist'],
    },
  },
  'tools.playlistGenerator': {
    processing: 'browser',
    formats: ['m3u', 'm3u8', 'mp3', 'wav'],
    keywords: {
      de: ['playlist erstellen', 'wiedergabeliste', 'sortieren', 'filtern', 'm3u'],
      en: ['create playlist', 'sort', 'filter', 'm3u'],
    },
    drop: {
      input: [
        'mp3',
        'wav',
        'flac',
        'ogg',
        'aac',
        'm4a',
        'wma',
        'opus',
        'm3u',
        'm3u8',
        'pls',
        'xspf',
      ],
      rank: 10,
      multiRank: 7,
      action: { de: 'Wiedergabeliste erstellen oder öffnen', en: 'Create or open a playlist' },
    },
  },
  'tools.alarmTool': {
    processing: 'browser',
    formats: ['mp3', 'wav'],
    keywords: {
      de: ['wecker', 'alarmton', 'klingelton', 'ton erzeugen', 'oszillator'],
      en: ['alarm clock', 'alarm sound', 'ringtone', 'generate tone', 'oscillator'],
    },
  },
  'tools.audioNormalizer': {
    processing: 'browser',
    formats: ['mp3', 'wav', 'flac', 'ogg', 'm4a'],
    keywords: {
      de: [
        'lauter machen',
        'leiser machen',
        'lautstärke angleichen',
        'lufs',
        'normalisieren',
        'podcast',
        'spotify',
        'youtube',
      ],
      en: [
        'make louder',
        'make quieter',
        'match volume',
        'lufs',
        'normalize',
        'podcast',
        'spotify',
        'youtube',
      ],
    },
    drop: {
      input: ['mp3', 'wav', 'flac', 'ogg', 'm4a'],
      rank: 2,
      multiRank: 3,
      action: { de: 'Lautstärke angleichen', en: 'Match the volume' },
      handoff: { channel: 'audio' },
    },
  },
  'tools.playlistToWebm': {
    processing: 'server',
    formats: ['mp3', 'webm', 'ogg'],
    keywords: {
      de: ['tracks zusammenfügen', 'audio verbinden', 'mix', 'kapitel', 'webm'],
      en: ['join tracks', 'merge audio', 'mix', 'chapters', 'webm'],
    },
    drop: {
      input: ['mp3', 'wav', 'flac', 'm4a', 'aac', 'ogg', 'opus'],
      rank: 9,
      multiRank: 1,
      action: {
        de: 'Mehrere Titel zu einer Datei verbinden',
        en: 'Join several tracks into one file',
      },
    },
  },
  'tools.audioCutter': {
    processing: 'hybrid',
    hybridNote: {
      de: 'Schneidet im Browser; nur für OGG (bzw. AAC/Opus ohne Browser-Unterstützung) wandelt unser Server in Deutschland den fertigen Ausschnitt um.',
      en: 'Cuts in the browser; only for OGG (or AAC/Opus without browser support) our server in Germany converts the finished clip.',
    },
    formats: ['mp3', 'wav', 'ogg', 'aac', 'flac', 'm4a'],
    keywords: {
      de: ['schneiden', 'zuschneiden', 'kürzen', 'trimmen', 'ausschnitt', 'klingelton'],
      en: ['cut', 'trim', 'crop', 'shorten', 'clip', 'ringtone'],
    },
    drop: {
      input: ['mp3', 'wav', 'ogg', 'aac', 'flac', 'm4a'],
      rank: 3,
      multiRank: 6,
      action: { de: 'Ausschnitt schneiden', en: 'Cut a clip' },
      handoff: { channel: 'audio', max: 1 },
    },
  },
  'imageTools.imageConverter': {
    processing: 'hybrid',
    hybridNote: {
      de: 'Gängige Formate im Browser; TIFF und HEIC wandelt unser Server in Deutschland um.',
      en: 'Common formats in the browser; TIFF and HEIC are converted on our server in Germany.',
    },
    formats: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'svg', 'tiff', 'heic', 'heif'],
    keywords: {
      de: [
        'bild umwandeln',
        'jpg in webp',
        'png in jpg',
        'heic in jpg',
        'bild komprimieren',
        'format ändern',
      ],
      en: [
        'convert image',
        'jpg to webp',
        'png to jpg',
        'heic to jpg',
        'compress image',
        'change format',
      ],
    },
    drop: {
      input: [
        'jpg',
        'jpeg',
        'png',
        'webp',
        'gif',
        'bmp',
        'svg',
        'avif',
        'tif',
        'tiff',
        'heic',
        'heif',
      ],
      serverInput: ['tif', 'tiff', 'heic', 'heif'],
      rank: 1,
      multiRank: 2,
      action: { de: 'Format umwandeln oder verkleinern', en: 'Convert or compress' },
      handoff: { channel: 'files', one: 'editor', many: 'batch' },
    },
  },
  'imageTools.batchImageEditor': {
    processing: 'hybrid',
    hybridNote: {
      de: 'Bearbeitung im Browser; nur der SVG-Export läuft über unseren Server in Deutschland.',
      en: 'Editing in the browser; only the SVG export runs through our server in Germany.',
    },
    formats: ['jpg', 'jpeg', 'png', 'webp', 'svg', 'zip', 'pdf'],
    keywords: {
      de: ['bildgröße ändern', 'skalieren', 'umbenennen', 'mehrere bilder', 'stapel', 'zip', 'pdf'],
      en: ['resize image', 'scale', 'rename', 'multiple images', 'batch', 'zip', 'pdf'],
    },
    drop: {
      input: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'],
      rank: 2,
      multiRank: 1,
      action: {
        de: 'Größe ändern und umbenennen, auch stapelweise',
        en: 'Resize and rename, also in batch',
      },
    },
  },
  'imageTools.photoCollage': {
    processing: 'browser',
    formats: ['jpg', 'png', 'webp'],
    keywords: {
      de: ['collage', 'fotocollage', 'bilder zusammenfügen', 'layout', 'vorlage'],
      en: ['collage', 'photo collage', 'combine images', 'layout', 'template'],
    },
    drop: {
      input: IMAGE,
      rank: 3,
      multiRank: 3,
      action: { de: 'Collage erstellen', en: 'Make a collage' },
    },
  },
  'diverseTools.colorExtractor': {
    processing: 'browser',
    formats: ['jpg', 'png', 'webp', 'gif'],
    keywords: {
      de: ['farben', 'farbpalette', 'hex', 'farbcode', 'dominante farbe', 'farbgenerator'],
      en: ['colors', 'color palette', 'hex', 'color code', 'dominant color', 'color generator'],
    },
    drop: {
      input: IMAGE,
      rank: 4,
      multiRank: 5,
      action: { de: 'Farben auslesen', en: 'Extract colors' },
    },
  },
  'diverseTools.videoConverter': {
    processing: 'server',
    formats: ['mp4', 'webm', 'avi', 'mov', 'ts', 'flv', 'mkv'],
    keywords: {
      de: ['video umwandeln', 'video konvertieren', 'mp4', 'format ändern'],
      en: ['convert video', 'change format', 'mp4'],
    },
    drop: {
      input: ['mp4', 'webm', 'avi', 'mov', 'mkv', 'flv', 'wmv', 'ts'],
      rank: 1,
      multiRank: 1,
      action: { de: 'Format umwandeln', en: 'Convert the format' },
    },
  },
  'diverseTools.textEditor': {
    processing: 'browser',
    formats: ['txt', 'html', 'md', 'pdf'],
    keywords: {
      de: ['text schreiben', 'dokument', 'notizen', 'markdown', 'pdf erstellen'],
      en: ['write text', 'document', 'notes', 'markdown', 'create pdf'],
    },
    drop: {
      input: ['txt', 'md', 'markdown', 'html', 'htm'],
      rank: 1,
      multiRank: 1,
      action: { de: 'Text bearbeiten und als PDF speichern', en: 'Edit text and save it as PDF' },
    },
  },
  'diverseTools.pdfEditor': {
    processing: 'browser',
    formats: ['pdf'],
    keywords: {
      de: [
        'pdf bearbeiten',
        'pdf zusammenführen',
        'pdf seiten drehen',
        'pdf unterschreiben',
        'pdf sortieren',
      ],
      en: ['edit pdf', 'merge pdf', 'rotate pdf pages', 'sign pdf', 'reorder pdf pages'],
    },
    drop: {
      input: ['pdf'],
      rank: 1,
      multiRank: 1,
      action: {
        de: 'Seiten ordnen, zusammenführen, signieren',
        en: 'Reorder, merge and sign pages',
      },
    },
  },
  // Admin-Karte (nur in overrides.*.json, Schlüssel historisch „textEditor-kopie“).
  'diverseTools.textEditor-kopie': {
    // Icons erzeugt der Server (Favicon-Tool main.py: POST convert/package); das Bild wird hochgeladen
    processing: 'server',
    formats: ['ico', 'png', 'webp', 'gif', 'bmp', 'svg'],
    keywords: {
      de: ['favicon', 'website icon', 'app icon', 'apple touch icon', 'ico erstellen'],
      en: ['favicon', 'website icon', 'app icon', 'apple touch icon', 'create ico'],
    },
    drop: {
      input: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg'],
      rank: 5,
      multiRank: 6,
      action: {
        de: 'Favicon für deine Website erstellen',
        en: 'Create a favicon for your website',
      },
    },
  },
};

export interface ToolWorkflow {
  id: string;
  /** i18n-Schlüssel der Schritte in Reihenfolge (Schlüssel von TOOL_CATALOG). */
  steps: readonly string[];
  title: Record<Lang, string>;
  description: Record<Lang, string>;
}

export const TOOL_WORKFLOWS: readonly ToolWorkflow[] = [
  {
    id: 'podcast',
    steps: ['tools.audioConverter', 'tools.audioNormalizer', 'tools.audioVisualizer'],
    title: { de: 'Podcast veröffentlichen', en: 'Publish a podcast' },
    description: {
      de: 'Format umwandeln, Lautstärke angleichen, Video für Social Media erstellen.',
      en: 'Convert the format, match the volume, create a video for social media.',
    },
  },
  {
    id: 'clip',
    steps: ['tools.audioCutter', 'tools.audioNormalizer', 'tools.audioVisualizer'],
    title: { de: 'Song-Ausschnitt als Video', en: 'Song clip as video' },
    description: {
      de: 'Ausschnitt schneiden, Lautstärke angleichen, Musikvideo für Reels oder TikTok erstellen.',
      en: 'Cut a clip, match the volume, create a music video for Reels or TikTok.',
    },
  },
  {
    id: 'images',
    steps: ['imageTools.imageConverter', 'imageTools.batchImageEditor', 'imageTools.photoCollage'],
    title: { de: 'Bilderserie vorbereiten', en: 'Prepare an image series' },
    description: {
      de: 'Bilder umwandeln, Größe stapelweise anpassen, zur Collage zusammenfügen.',
      en: 'Convert images, resize them in batch, combine them into a collage.',
    },
  },
  {
    id: 'palette',
    steps: ['diverseTools.colorExtractor', 'imageTools.photoCollage'],
    title: { de: 'Farbpalette für die Collage', en: 'Color palette for a collage' },
    description: {
      de: 'Farben aus einem Foto auslesen und die Collage passend gestalten.',
      en: 'Read the colors from a photo and style the collage to match.',
    },
  },
];

export interface ResolvedWorkflowStep {
  key: string;
  title: string;
  link: string;
  svg: string;
}

export interface ResolvedWorkflow {
  id: string;
  title: string;
  description: string;
  steps: ResolvedWorkflowStep[];
}

/** Karte der Seite (Titel mit Umbruch erlaubt, Link, Icon) für die Auflösung der Ketten. */
export interface WorkflowTool {
  title: string;
  link: string;
  svg: string;
}

/**
 * Ketten für eine Sprache: Schritte, deren Karte im Admin ausgeblendet ist oder fehlt,
 * entfallen; bleiben weniger als zwei Schritte übrig, entfällt die ganze Kette.
 * Der Titel eines Schritts ist die erste Zeile des Kartentitels (ohne Formatzeile).
 */
export function resolveWorkflows(
  tools: ReadonlyMap<string, WorkflowTool>,
  lang: Lang,
  workflows: readonly ToolWorkflow[] = TOOL_WORKFLOWS,
): ResolvedWorkflow[] {
  return workflows.flatMap((wf) => {
    const steps = wf.steps.flatMap((key) => {
      const tool = tools.get(key);
      return tool
        ? [{ key, title: tool.title.split('\n')[0] ?? tool.title, link: tool.link, svg: tool.svg }]
        : [];
    });
    return steps.length >= 2
      ? [{ id: wf.id, title: wf.title[lang], description: wf.description[lang], steps }]
      : [];
  });
}
