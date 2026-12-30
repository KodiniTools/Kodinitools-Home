// Einzige Datenquelle der Seite „Tutorials“ (/tutorials/, /en/tutorials/).
//
// Neues Video-Tutorial? Hier oben einen Eintrag ergänzen und die Vorschaubilder
// (16:9, 640 und 1280 px breit, WebP) nach public/image/tutorials/ legen.
// Die Videodatei (<video>.mp4, Untertitel <video>.en.vtt) kommt auf dem Server nach
// /var/www/kodinitools.com/videos/; sie liegt nicht im Repository.
// tests/unit/tutorials.spec.ts meldet, wenn ein Video aus einem Blogartikel
// (data-youtube-id) oder von der Startseite hier fehlt.

import type { Lang } from '../i18n/lang';

type Localized = Readonly<Record<Lang, string>>;

export interface Tutorial {
  /**
   * YouTube-Video-ID (youtu.be/<id>): Blogartikel und Startseite betten dieses Video ein.
   * Fehlt, solange es das Video dort noch nicht gibt; die Seite selbst braucht sie nicht.
   */
  youtubeId?: string;
  /** Dateiname des eigenen Videos in /videos/ ohne Endung. */
  video: string;
  /** Es gibt englische Untertitel (/videos/<video>.en.vtt). */
  subtitles: boolean;
  /** Titel auf der Seite und im Player (iframe title). */
  title: Localized;
  /** Ein Satz: was das Video zeigt. */
  summary: Localized;
  /** Dateiname der Vorschaubilder ohne „-<lang>-<breite>.webp“, z. B. „audio-schneiden“. */
  poster: string;
  /** Ausführlicher Blogartikel (Slug je Sprache in src/content/blog/<lang>/). */
  article?: Localized;
  /** Blogbeitrag außerhalb von src/content/blog/ (im Tool selbst), als Pfad je Sprache. */
  articlePath?: Localized;
  /** Ziel des zweiten Links (Tool oder Seite) mit Beschriftung. */
  target: { href: Localized; label: Localized };
  /** Fest oben, allein und mittig über dem Raster (genau ein Video). */
  featured?: boolean;
}

/** Reihenfolge = Reihenfolge auf der Seite; das Video mit featured steht immer oben (danach neueste zuerst). */
export const TUTORIALS: readonly Tutorial[] = [
  {
    youtubeId: 'cGShny9WY0o',
    video: 'was-ist-kodinitools',
    subtitles: true,
    featured: true,
    title: {
      de: 'Was ist KodiniTools? 20 kostenlose Online-Tools ohne Abo und Anmeldung',
      en: 'What is KodiniTools? 20 free online tools without subscription or sign-up',
    },
    summary: {
      de: 'Alle Tools im Überblick: was sie können und wie du startest.',
      en: 'All tools at a glance: what they do and how to get started.',
    },
    poster: 'was-ist-kodinitools',
    target: {
      href: { de: '/', en: '/en/' },
      label: { de: 'Alle Tools ansehen', en: 'See all tools' },
    },
  },
  {
    youtubeId: 'vCAKhgke3p0',
    video: 'playlistkonverter',
    subtitles: true,
    title: {
      de: 'Playlist-Konverter: mehrere MP3 und Songs zu einer Datei zusammenfügen',
      en: 'Playlist Converter: join multiple MP3s and songs into one file',
    },
    summary: {
      de: 'Vom ersten Titel bis zum fertigen Mix: Reihenfolge, Zuschnitt, Übergänge und Lautstärke einstellen, Cover und Tags vergeben, mit Kapiteln herunterladen.',
      en: 'From the first track to the finished mix: set order, trimming, transitions and loudness, add cover and tags, download with chapters.',
    },
    poster: 'playlistkonverter',
    article: { de: 'mp3-dateien-zusammenfuegen', en: 'merge-mp3-files' },
    target: {
      href: { de: '/playlistkonverter/', en: '/playlistkonverter/' },
      label: { de: 'Wiedergabelisten-Konverter öffnen', en: 'Open Playlist Converter' },
    },
  },
  {
    youtubeId: 'vachtkHxoKc',
    video: 'audiokonverter',
    subtitles: true,
    title: {
      de: 'Audio-Konverter: MP3, WAV, FLAC und mehr umwandeln',
      en: 'Audio Converter: convert MP3, WAV, FLAC and more',
    },
    summary: {
      de: 'Von der ersten Datei bis zum Download: Ordner und ZIP-Archive laden, Format und Qualität richtig wählen, Ergebnisse anhören, speichern und teilen.',
      en: 'From the first file to the download: load folders and ZIP archives, choose the right format and quality, listen to the results, save and share them.',
    },
    poster: 'audiokonverter',
    article: { de: 'audiodatei-format-aendern', en: 'change-audio-file-format' },
    target: {
      href: { de: '/audiokonverter/', en: '/audiokonverter/' },
      label: { de: 'Audio-Konverter öffnen', en: 'Open Audio Converter' },
    },
  },
  {
    youtubeId: 'xKDnjQCnBz0',
    video: 'collagemaker',
    subtitles: true,
    title: {
      de: 'Collage-Maker: Fotocollage erstellen, gestalten und herunterladen',
      en: 'Collage Maker: create, design and download a photo collage',
    },
    summary: {
      de: 'Vom ersten Foto bis zur fertigen Datei: Layouts, Leinwand, Bilder anordnen und zuschneiden, Effekte, Rahmen, Texte, eigene Vorlagen und Export.',
      en: 'From the first photo to the finished file: layouts, canvas, arranging and cropping images, effects, frames, text, your own templates and export.',
    },
    poster: 'collagemaker',
    article: { de: 'fotocollage-erstellen', en: 'photo-collage-free-online' },
    target: {
      href: { de: '/collagemaker/', en: '/collagemaker/' },
      label: { de: 'Collage-Maker öffnen', en: 'Open Collage Maker' },
    },
  },
  {
    youtubeId: '1chx34Z2Ajg',
    video: 'bildkonverter',
    subtitles: true,
    title: {
      de: 'Bildkonverter: Bilder umwandeln, zuschneiden und Hintergrund entfernen',
      en: 'Image Converter: convert, crop and remove the background',
    },
    summary: {
      de: 'Vom ersten Bild bis zur fertigen Datei: umwandeln, zuschneiden, Farben verbessern, freistellen, beschriften, Collagen und viele Bilder auf einmal.',
      en: 'From the first image to the finished file: convert, crop, improve colors, cut out, add text, build collages and process many images at once.',
    },
    poster: 'bildkonverter',
    article: { de: 'jpg-zu-webp-konvertieren', en: 'jpg-to-webp-converter' },
    target: {
      href: { de: '/bildkonverter/', en: '/bildkonverter/' },
      label: { de: 'Bildkonverter öffnen', en: 'Open Image Converter' },
    },
  },
  {
    youtubeId: 'U91mAT-rZzM',
    video: 'texteditor',
    subtitles: true,
    title: {
      de: 'Texteditor: Texte online schreiben, gestalten und als PDF speichern',
      en: 'Text Editor: write, style and save text as a PDF online',
    },
    summary: {
      de: 'Eine Einladung vom ersten Wort bis zur fertigen PDF: Schrift, Listen, Bilder, Seitenformat, Textwerkzeuge und Sicherung.',
      en: 'An invitation from the first word to the finished PDF: fonts, lists, images, page format, text tools and backup.',
    },
    poster: 'texteditor',
    article: { de: 'texteditor-online', en: 'online-text-editor' },
    target: {
      href: { de: '/texteditor/', en: '/texteditor/' },
      label: { de: 'Texteditor öffnen', en: 'Open Text Editor' },
    },
  },
  {
    youtubeId: 'vrbEBAMVb_w',
    video: 'wasserzeichen',
    subtitles: true,
    title: {
      de: 'Wasserzeichen für mehrere Bilder gleichzeitig',
      en: 'Watermark multiple images at once',
    },
    summary: {
      de: 'Den Text einmal eingeben, Schrift, Farbe, Deckkraft und Position einstellen und alle ausgewählten Bilder als ZIP speichern.',
      en: 'Enter the text once, set font, color, opacity and position, and save all selected images as a ZIP.',
    },
    poster: 'wasserzeichen',
    article: { de: 'wasserzeichen-mehrere-bilder', en: 'watermark-multiple-images' },
    target: {
      href: { de: '/bilderseriebearbeiten/', en: '/bilderseriebearbeiten/' },
      label: { de: 'Bildserie bearbeiten öffnen', en: 'Open Batch Image Editor' },
    },
  },
  {
    youtubeId: 's0JyfQJR3NA',
    video: 'playlist-generator',
    subtitles: true,
    title: {
      de: 'Playlist Generator: Wiedergabeliste erstellen',
      en: 'Playlist Generator: create a playlist',
    },
    summary: {
      de: 'Audiodateien hinzufügen, die Reihenfolge festlegen und die Wiedergabeliste speichern, zum Beispiel als M3U.',
      en: 'Add audio files, set the order and save the playlist, for example as M3U.',
    },
    poster: 'playlist-generator',
    articlePath: { de: '/playlist_generator/blog', en: '/playlist_generator/blog?lang=en' },
    target: {
      href: { de: '/playlist_generator/', en: '/playlist_generator/' },
      label: { de: 'Playlist-Generator öffnen', en: 'Open Playlist Generator' },
    },
  },
  {
    youtubeId: 'wWIvef0wdL0',
    video: 'farbextraktor',
    subtitles: true,
    title: {
      de: 'Kodini Farbextraktor: Farben aus einem Bild auslesen',
      en: 'Kodini Color Extractor: pull colors from an image',
    },
    summary: {
      de: 'Ein Bild laden, die dominanten Farben als HEX oder RGB auslesen und daraus eine passende Farbpalette erzeugen.',
      en: 'Load an image, read its dominant colors as HEX or RGB and build a matching color palette from them.',
    },
    poster: 'farbextraktor',
    article: { de: 'farbextraktor-farbpalette', en: 'color-extractor-palette-generator' },
    target: {
      href: { de: '/kodini-color-extractor/', en: '/kodini-color-extractor/' },
      label: { de: 'Farbextraktor öffnen', en: 'Open Color Extractor' },
    },
  },
  {
    youtubeId: 'v-KeGEXcc1c',
    video: 'bildformat',
    subtitles: true,
    title: {
      de: 'Welches Bildformat? JPG, PNG, WebP oder TIFF richtig wählen',
      en: 'Which image format? Choosing between JPG, PNG, WebP and TIFF',
    },
    summary: {
      de: 'Welches Format für Website, Shop, Logo, Social Media oder Druck passt und mit welchen Einstellungen du es speicherst.',
      en: 'Which format suits a website, shop, logo, social media or print, and which settings to save it with.',
    },
    poster: 'bildformat-waehlen',
    article: { de: 'bildformat-waehlen', en: 'choose-image-format' },
    target: {
      href: { de: '/bildkonverter/', en: '/bildkonverter/' },
      label: { de: 'Bildkonverter öffnen', en: 'Open Image Converter' },
    },
  },
  {
    youtubeId: 'SAoA4aOVHco',
    video: 'visualizer-effekte',
    subtitles: true,
    title: {
      de: 'Audio Visualizer: über 170 Effekte im Überblick',
      en: 'Audio Visualizer: more than 170 effects at a glance',
    },
    summary: {
      de: 'Effekte aus sieben Gruppen auswählen, als Ebenen kombinieren und auf Bass, Höhen oder den Beat reagieren lassen.',
      en: 'Pick effects from seven groups, combine them as layers and let them react to bass, treble or the beat.',
    },
    poster: 'visualizer-effekte',
    article: { de: 'visualizer-effekte', en: 'visualizer-effects' },
    target: {
      href: { de: '/visualizer/', en: '/visualizer/' },
      label: { de: 'Visualizer öffnen', en: 'Open Visualizer' },
    },
  },
  {
    youtubeId: 'Mb5xO_0wPFs',
    video: 'alarmtool',
    subtitles: true,
    title: {
      de: 'Alarmtool: eigenen Alarmton erstellen und aufnehmen',
      en: 'Alarm Tool: create and record your own alarm sound',
    },
    summary: {
      de: 'Einen Alarmton aus bis zu 12 Oszillatoren bauen, Hüllkurve und Filter einstellen, speichern und als Audiodatei aufnehmen.',
      en: 'Build an alarm sound from up to 12 oscillators, set envelope and filter, save it and record it as an audio file.',
    },
    poster: 'alarmtool',
    article: { de: 'alarmtool-eigener-alarmton', en: 'alarm-tool-custom-alarm-sound' },
    target: {
      href: { de: '/alarmtool/', en: '/alarmtool/' },
      label: { de: 'Alarmtool öffnen', en: 'Open Alarm Tool' },
    },
  },
  {
    youtubeId: '2a9TRCBwzhQ',
    video: 'audio-normalizer',
    subtitles: true,
    title: {
      de: 'Audio Normalizer: Lautstärke angleichen',
      en: 'Audio Normalizer: even out loudness',
    },
    summary: {
      de: 'Einen Lautheits-Zielwert wählen, zum Beispiel für Spotify oder Podcasts, und die Datei auf diese Lautheit bringen.',
      en: 'Pick a loudness target, for example for Spotify or podcasts, and bring your file to that loudness.',
    },
    poster: 'audio-normalisieren',
    article: { de: 'audio-normalisieren', en: 'normalize-audio-online' },
    target: {
      href: { de: '/audionormalisierer/', en: '/audionormalisierer/' },
      label: { de: 'Audio-Normalizer öffnen', en: 'Open Audio Normalizer' },
    },
  },
  {
    youtubeId: '0kchQFbm6WY',
    video: 'audio-schneider',
    subtitles: true,
    title: {
      de: 'Audio schneiden im Browser: kostenlos und ohne Anmeldung',
      en: 'Cut audio in your browser: free, no sign-up',
    },
    summary: {
      de: 'Datei laden, Start und Ende in der Wellenform setzen, die Auswahl vorhören und exportieren.',
      en: 'Load a file, set start and end in the waveform, preview the selection and export it.',
    },
    poster: 'audio-schneiden',
    article: { de: 'audio-schneiden-online', en: 'cut-audio-online' },
    target: {
      href: { de: '/audio-cutter/', en: '/audio-cutter/' },
      label: { de: 'Audio-Schneider öffnen', en: 'Open Audio Cutter' },
    },
  },
  {
    youtubeId: 'uKuk91efjZ0',
    video: 'beat-marker',
    subtitles: true,
    title: {
      de: 'Audio Visualizer: So funktionieren Beat-Drop Marker',
      en: 'Audio Visualizer: how beat-drop markers work',
    },
    summary: {
      de: 'Einen Zeitpunkt markieren und dort Visualizer, Hintergrund, Text oder Track wechseln lassen.',
      en: 'Mark a point in time and switch the visualizer, background, text or track right there.',
    },
    poster: 'beat-drop-marker',
    article: { de: 'visualizer-beat-drop-marker', en: 'visualizer-beat-drop-markers' },
    target: {
      href: { de: '/visualizer/', en: '/visualizer/' },
      label: { de: 'Visualizer öffnen', en: 'Open Visualizer' },
    },
  },
  {
    youtubeId: 'FqiYN7FrBAI',
    video: 'equalizer-19',
    subtitles: true,
    title: {
      de: 'Online-Equaliser: Aufnahme-Funktion erklärt',
      en: 'Online Equalizer: recording feature explained',
    },
    summary: {
      de: 'Im 19-Band-Equalizer eine Quelle wählen, das Format einstellen, aufnehmen und die Datei speichern.',
      en: 'Choose a source in the 19-band equalizer, set the format, record and save the file.',
    },
    poster: 'equalizer-aufnahme',
    article: { de: 'equalizer-19-aufnahme', en: 'equalizer-19-recording' },
    target: {
      href: { de: '/equaliser19/', en: '/equaliser19/' },
      label: { de: 'Equalizer öffnen', en: 'Open Equalizer' },
    },
  },
  {
    youtubeId: '462aLhEXXsw',
    video: 'pdf-designer',
    subtitles: true,
    title: {
      de: 'PDF-Designer: Eigene Titelseite gestalten',
      en: 'PDF designer: design your own front page',
    },
    summary: {
      de: 'Eine Titelseite mit Vorlagen, Formen und Text gestalten, bevor die Bilder als PDF exportiert werden.',
      en: 'Design a front page with templates, shapes and text before exporting your images as a PDF.',
    },
    poster: 'pdf-designer',
    article: { de: 'pdf-aus-bildern-erstellen', en: 'create-pdf-from-images' },
    target: {
      href: { de: '/bilderseriebearbeiten/', en: '/bilderseriebearbeiten/' },
      label: { de: 'Bildserie bearbeiten öffnen', en: 'Open Batch Image Editor' },
    },
  },
];

/** Vorschaubilder (16:9) in public/image/tutorials/. */
export const TUTORIAL_POSTER_WIDTHS = [640, 1280] as const;
export const TUTORIAL_POSTER_RATIO = { width: 16, height: 9 } as const;

export function tutorialPoster(t: Tutorial, lang: Lang, width: number): string {
  // Das Vorstellungsvideo nutzt die Bilder der Startseite (public/image/home/).
  if (t.poster === 'was-ist-kodinitools') {
    return `/image/home/video-was-ist-kodinitools-${lang}-${width}.webp`;
  }
  return `/image/tutorials/${t.poster}-${lang}-${width}.webp`;
}

export const videoUrl = (t: Tutorial): string => `/videos/${t.video}.mp4`;
export const subtitleUrl = (t: Tutorial): string | undefined =>
  t.subtitles ? `/videos/${t.video}.en.vtt` : undefined;
