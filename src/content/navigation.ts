// Einzige Datenquelle der globalen Navigation.
//
// Daraus entstehen
//   - src/components/GlobalNav.astro (Seiten dieser Website) und
//   - public/partials/nav.html samt dist/partials/nav.en.html (SSI-Partial der Tool-Seiten).
//
// Neues Tool oder neuer Hauptpunkt? Nur hier eintragen, danach `npm run nav` ausführen
// (schreibt die erzeugten Abschnitte in public/partials/nav.html). Der Build erzeugt
// dist/partials/nav.html und nav.en.html in jedem Fall frisch aus diesen Daten;
// tests/unit/navigation.spec.ts meldet, wenn die eingecheckte Datei abweicht.
//
// Nicht Teil dieser Quelle: die Tool-Karten der Startseite (src/locales/*.json, im Admin
// bearbeitbar) und die eigene Navigation des modernen Startseiten-Designs (home-ui.ts).

import type { Lang } from '../i18n/lang';

type Localized = Readonly<Record<Lang, string>>;

export const NAV_SITE = 'https://kodinitools.com';

export interface NavTool {
  /** i18n-Schlüssel im Partial, z. B. „nav.mp3Converter“. */
  key: string;
  /** Pfad des Tools auf kodinitools.com, mit Schrägstrich am Anfang und Ende. */
  path: string;
  label: Localized;
}

export interface NavGroup {
  key: string;
  label: Localized;
  tools: readonly NavTool[];
}

export interface NavPage {
  key: string;
  label: Localized;
  /**
   * Ein Pfad: eigenständige Anwendung (Bildergalerie, Kontaktformular), englisch über ?lang=en.
   * Zwei Pfade: Seite dieser Website mit eigener englischer Route.
   */
  path: string | Localized;
  /** Nur in der Navigation dieser Website, nicht im Partial der Tool-Seiten. */
  homeOnly?: boolean;
}

export const NAV_GROUPS: readonly NavGroup[] = [
  {
    key: 'nav.audioTools',
    label: { de: 'Audiotools', en: 'Audio Tools' },
    tools: [
      {
        key: 'nav.mp3Converter',
        path: '/mp3konverter/',
        label: { de: 'MP3-Konverter', en: 'MP3 Converter' },
      },
      {
        key: 'nav.audioEqualizer',
        path: '/audioequalizer/',
        label: { de: 'Interaktiver Audio-Equalizer', en: 'Interactive Audio Equalizer' },
      },
      {
        key: 'nav.modernPlayer',
        path: '/modernermusikplayer/',
        label: { de: 'Moderner Musikplayer', en: 'Modern Music Player' },
      },
      {
        key: 'nav.ultimatePlayer',
        path: '/ultimativer-musikplayer/',
        label: { de: 'Ultimativer Musikplayer', en: 'Ultimate Music Player' },
      },
      {
        key: 'nav.playlistGenerator',
        path: '/playlist_generator/',
        label: { de: 'Wiedergabelisten-Generator', en: 'Audio Playlist Generator' },
      },
      {
        key: 'nav.playlistConverter',
        path: '/playlistkonverter/',
        label: { de: 'Wiedergabelisten-Konverter', en: 'Audio Playlist Converter' },
      },
      {
        key: 'nav.alarmTool',
        path: '/alarmtool/',
        label: { de: 'Alarmtool', en: 'Alarm Tool' },
      },
      {
        key: 'nav.audioNormalizer',
        path: '/audionormalisierer/',
        label: { de: 'Audio-Normalizer', en: 'Audio Normalizer' },
      },
      {
        key: 'nav.audioCutter',
        path: '/audio-cutter/',
        label: { de: 'Audio-Schneider', en: 'Audio Cutter' },
      },
      {
        key: 'nav.visualizer',
        path: '/visualizer/',
        label: { de: 'Visualizer', en: 'Visualizer' },
      },
      {
        key: 'nav.equalizer19',
        path: '/equaliser19/',
        label: { de: '19-Band Equalizer', en: '19-Band Equalizer' },
      },
      {
        key: 'nav.audioConverter',
        path: '/audiokonverter/',
        label: { de: 'Audio-Konverter', en: 'Audio Converter' },
      },
    ],
  },
  {
    key: 'nav.imageTools',
    label: { de: 'Bildtools', en: 'Image Tools' },
    tools: [
      {
        key: 'nav.imageConverter',
        path: '/bildkonverter/',
        label: { de: 'Bildkonverter', en: 'Image Converter' },
      },
      {
        key: 'nav.batchImageEditor',
        path: '/bilderseriebearbeiten/',
        label: { de: 'Bildserie bearbeiten', en: 'Batch Image Editor' },
      },
      {
        key: 'nav.photoCollage',
        path: '/collagemaker/',
        label: { de: 'Fotocollage', en: 'Photo Collage' },
      },
      {
        key: 'nav.colorExtractor',
        path: '/kodini-color-extractor/',
        label: { de: 'Kodini Farbextraktor', en: 'Kodini Color Extractor' },
      },
      {
        key: 'nav.faviconConverter',
        path: '/favicon-tool/',
        label: { de: 'Favicon-Generator', en: 'Favicon Generator' },
      },
    ],
  },
  {
    key: 'nav.tools',
    label: { de: 'Tools', en: 'Tools' },
    tools: [
      {
        key: 'nav.videoConverter',
        path: '/videokonverter/',
        label: { de: 'Videokonverter', en: 'Video Converter' },
      },
      {
        key: 'nav.textEditor',
        path: '/texteditor/',
        label: { de: 'Texteditor', en: 'Text Editor' },
      },
      {
        key: 'nav.pdfEditor',
        path: '/pdf-editor/',
        label: { de: 'PDF-Editor', en: 'PDF Editor' },
      },
    ],
  },
];

export const NAV_PAGES: readonly NavPage[] = [
  { key: 'nav.blog', label: { de: 'Blog', en: 'Blog' }, path: { de: '/blog/', en: '/en/blog/' } },
  {
    key: 'nav.tutorials',
    label: { de: 'Tutorials', en: 'Tutorials' },
    path: { de: '/tutorials/', en: '/en/tutorials/' },
  },
  {
    key: 'nav.imageGallery',
    label: { de: 'Bildergalerie', en: 'Image Gallery' },
    path: '/bildergalerie/',
  },
  { key: 'nav.faq', label: { de: 'FAQ', en: 'FAQ' }, path: { de: '/faq/', en: '/en/faq/' } },
  {
    key: 'nav.about',
    label: { de: 'Über mich', en: 'About' },
    path: { de: '/ueber-mich/', en: '/en/about/' },
  },
  { key: 'nav.contact', label: { de: 'Kontakt', en: 'Contact' }, path: '/kontaktformular/' },
  {
    key: 'nav.donate',
    label: { de: 'Spenden', en: 'Donate' },
    path: { de: '/spenden/', en: '/en/donate/' },
    homeOnly: true,
  },
];

/** aria-labels der Navigation (Schlüssel wie im Partial). */
export const NAV_ARIA: Readonly<Record<string, Localized>> = {
  'aria.toggleTheme': { de: 'Theme wechseln', en: 'Toggle theme' },
  'aria.selectLanguage': { de: 'Sprache wählen', en: 'Select language' },
  'aria.menuOpen': { de: 'Menü öffnen', en: 'Open menu' },
  'aria.menuClose': { de: 'Menü schließen', en: 'Close menu' },
  'aria.mainNav': { de: 'Hauptnavigation', en: 'Main navigation' },
};

/** Hat die Seite eine eigene englische Route auf dieser Website? */
export function isLocalPage(page: NavPage): page is NavPage & { path: Localized } {
  return typeof page.path !== 'string';
}

/** Absolute Adresse eines Pfads auf kodinitools.com. */
export function navUrl(path: string): string {
  return `${NAV_SITE}${path}`;
}

/** Seiten-Paare DE → EN für den Sprachumschalter (Startseite plus alle Seiten mit zwei Pfaden). */
export function navPagePairs(): Record<string, string> {
  const pairs: Record<string, string> = { '/': '/en/' };
  for (const page of NAV_PAGES) if (isLocalPage(page)) pairs[page.path.de] = page.path.en;
  return pairs;
}
