// Feste UI-Texte der Startseite (nicht im Admin editierbar) je Sprache.
// Admin-editierbare Texte kommen aus src/locales/*.json über content.ts.

import type { Lang } from './lang';

export interface HomeUi {
  /** Fallback, wenn hero.title leer ist (auch für die Tipp-Animation). */
  heroTitleFallback: string;
  cta: string;
  favoritesTitle: string;
  favoritesClearAll: string;
  imageToolsTitle: string;
  favAdd: string;
  favRemove: string;
  favTitle: string;
  open: string;
  /** Beschriftung der Kategorie-Leiste (Kompakt-Layout) für Screenreader. */
  catNavLabel: string;
  /** Werkbank: Plakette und Filter nach Verarbeitung (Admin > Layout). */
  procLabel: Record<'browser' | 'server' | 'hybrid', string>;
  procFilterLabel: string;
  procFilterAll: string;
  procNoResults: string;
  /** Abschnitt „Workflows“ (Admin > Layout > Workflows). */
  workflows: { title: string; intro: string; hint: string };
  /** Such-Overlay (Strg/Cmd + K, Admin > Layout > Suche). */
  palette: {
    trigger: string;
    keyHint: string;
    keyHintMac: string;
    title: string;
    placeholder: string;
    noResults: string;
    favorites: string;
    recent: string;
    all: string;
    results: string;
    help: string;
    close: string;
  };
  /** Dropzone im Hero (Admin > Layout > Dropzone, nur modernes Design). */
  dropzone: DropzoneUi;
  /** Alt-Text einer Hero-Kachel (Index ab 0). */
  heroCellAlt: (index: number) => string;
  /** Hinweis an Links auf Seiten, die es nur auf Deutsch gibt (leer = kein Hinweis). */
  germanOnly: string;
  /** Modernes Design (Admin > Layout): Texte, für die es keinen Locale-Schlüssel gibt. */
  modern: ModernHomeUi;
}

/**
 * Texte der Dropzone. Platzhalter: {n} Anzahl, {name} Datei oder Endung, {ext} Endung,
 * {list} Dateinamen. Dateiarten: audio, image, video, text, pdf, playlist.
 */
export interface DropzoneUi {
  region: string;
  titleDesk: string;
  titleMob: string;
  sub: string;
  pick: string;
  veil: string;
  busy: string;
  local: string;
  found: string;
  more: string;
  less: string;
  close: string;
  foot: string;
  /** Fußzeile, wenn mindestens ein vorgeschlagenes Tool die Datei direkt übernimmt. */
  footDirect: string;
  /** Hinweis am Tool, das die Datei direkt übernimmt. */
  direct: string;
  /** Dasselbe, wenn von mehreren Dateien nur die erste passt. Platzhalter {name} = Datei. */
  directFirst: string;
  /** Statusmeldung, während die Datei für das Tool abgelegt wird. Platzhalter {name} = Tool. */
  opening: string;
  server: string;
  serverFor: string;
  unknownTitle: string;
  unknownBody: string;
  emptyTitle: string;
  emptyBody: string;
  allTools: string;
  other: string;
  files: string;
  skipped: string;
  kindOne: Record<DropKindName, string>;
  kindMany: Record<DropKindName, string>;
  groupOne: Record<DropKindName, string>;
  groupMany: Record<DropKindName, string>;
}

export type DropKindName = 'audio' | 'image' | 'video' | 'text' | 'pdf' | 'playlist';

/** Kategorien der Reiter im modernen Design. */
export type ModernCat = 'audio' | 'image' | 'media';

/** Reiter einschließlich „Alle“ (zeigt jede Karte). */
export type ModernTab = ModernCat | 'all';

export interface ModernHomeUi {
  eyebrow: string;
  /** Alt-Text des Hero-Bilds (statt Logo-Kachel). */
  heroImageAlt: string;
  searchButton: string;
  searchLabel: string;
  catGroupLabel: string;
  /** Kleine Zeile über dem Sektionstitel je Reiter bzw. bei der Suche. */
  kicker: Record<ModernTab | 'search', string>;
  /** Titel/Beschreibung der Reiter ohne eigene Sektion in den Locales (Video & Text, Alle). */
  mediaTitle: string;
  mediaDescription: string;
  allTitle: string;
  allDescription: string;
  /** „Alle 12 Audio-Tools anzeigen“ – {n} = Zahl der Karten, {title} = Titel des Reiters. */
  showAll: string;
  /** Knopf im Reiter „Alle“ – {n} = Zahl aller Karten (ohne doppeltes „Alle … Alle Tools“). */
  showAllTools: string;
  /** Vorstellungsvideo zwischen Raster und „So arbeitet KodiniTools“ (lädt erst nach Klick). */
  video: {
    title: string;
    play: string;
    caption: string;
    link: string;
  };
  /** Abschnitt „So arbeitet KodiniTools“ unter dem Raster: Verarbeitung und Datenschutz. */
  how: {
    title: string;
    lead: string;
    items: readonly { title: string; text: string }[];
  };
  /** Textabsatz unter dem Raster: beliebte Tools als Textlinks, Formatvergleich, Blog. */
  popular: {
    title: string;
    lead: string;
    links: readonly { label: string; href: string }[];
    /** Wort vor dem letzten Link („und“ / „and“). */
    and: string;
    guideText: string;
    guideLink: string;
    guideHref: string;
    blogText: string;
    blogLink: string;
  };
  /** Beschreibung bei aktiver Suche – {q} = Suchbegriff. */
  searchFor: string;
  /** Ansage für Screenreader nach Reiterwechsel oder Suche – {n} = Zahl der Karten. */
  resultCount: string;
  nav: {
    label: string;
    tools: string;
    blog: string;
    tutorials: string;
    gallery: string;
    faq: string;
    about: string;
    contact: string;
    donate: string;
    /** Beschriftung der Link-Liste in der Fußzeile (Screenreader). */
    footerLabel: string;
    search: string;
    theme: string;
    language: string;
    menuOpen: string;
    menuClose: string;
  };
  footerTagline: string;
  imprint: string;
  privacy: string;
}

export const HOME_UI: Record<Lang, HomeUi> = {
  de: {
    heroTitleFallback: 'Kostenlose Online-Tools für Audio & Bild',
    cta: 'Jetzt starten',
    favoritesTitle: 'Meine Favoriten',
    favoritesClearAll: 'Alle entfernen',
    imageToolsTitle: 'Bild-Tools',
    favAdd: 'Zu Favoriten hinzufügen',
    favRemove: 'Aus Favoriten entfernen',
    favTitle: 'Favorit',
    open: 'Öffnen',
    catNavLabel: 'Tool-Kategorien',
    procLabel: { browser: 'Im Browser', server: 'Server (DE)', hybrid: 'Hybrid' },
    procFilterLabel: 'Tools nach Verarbeitung filtern',
    procFilterAll: 'Alle',
    procNoResults: 'Keine Tools in dieser Auswahl.',
    workflows: {
      title: 'Workflows: Tools kombinieren',
      intro:
        'Viele Aufgaben brauchen zwei oder drei Schritte. Diese Ketten zeigen dir, welche Tools du nacheinander nutzt.',
      hint: 'Lade das Ergebnis herunter und wähle die Datei im nächsten Schritt aus. Alles ohne Registrierung.',
    },
    palette: {
      trigger: 'Tool finden',
      keyHint: 'Strg K',
      keyHintMac: '⌘ K',
      title: 'Tools durchsuchen',
      placeholder: 'Aufgabe, Tool oder Format, z. B. „lauter machen“, „schneiden“, „HEX“',
      noResults: 'Kein Tool gefunden. Probiere einen anderen Begriff oder ein Dateiformat.',
      favorites: 'Favoriten',
      recent: 'Zuletzt genutzt',
      all: 'Alle Tools',
      results: 'Treffer',
      help: '↑ ↓ wählen · Enter öffnen · Esc schließen',
      close: 'Schließen',
    },
    dropzone: {
      region: 'Datei prüfen und passende Tools finden',
      titleDesk: 'Datei hier ablegen',
      titleMob: 'Welches Tool passt zu deiner Datei?',
      sub: 'Wir zeigen dir passende Tools. Deine Datei bleibt dabei auf deinem Gerät.',
      pick: 'Datei wählen',
      veil: 'Loslassen, um passende Tools zu sehen',
      busy: 'Datei wird geprüft …',
      local: 'Nichts hochgeladen: Die Datei wurde nur in deinem Browser geprüft.',
      found: '{n} passende Tools gefunden',
      more: 'Weitere passende Tools ({n})',
      less: 'Weniger anzeigen',
      close: 'Schließen',
      foot: 'Im Tool wählst du die Datei noch einmal aus.',
      footDirect:
        'Tools mit „Öffnet mit deiner Datei“ übernehmen sie direkt. Bei den anderen wählst du sie im Tool noch einmal aus.',
      direct: 'Öffnet mit deiner Datei',
      directFirst: 'Öffnet mit deiner Datei „{name}“ (eine Datei auf einmal)',
      opening: '{name} wird mit deiner Datei geöffnet …',
      server: 'Läuft auf unserem Server in Deutschland: Die Datei wird dafür hochgeladen.',
      serverFor: 'Für {ext} lädt das Tool die Datei auf unseren Server in Deutschland.',
      unknownTitle: 'Für dieses Format haben wir kein Tool',
      unknownBody:
        '„{name}“ kann keines unserer Tools öffnen. Suche nach einem Format oder sieh dir alle Tools an.',
      emptyTitle: 'Die Datei ist leer',
      emptyBody: '„{name}“ hat 0 Byte. Wähle eine andere Datei.',
      allTools: 'Alle Tools ansehen',
      other: 'Andere Datei wählen',
      files: '{n} Dateien',
      skipped: 'Ohne passendes Tool: {list}',
      kindOne: {
        audio: 'Audio',
        image: 'Bild',
        video: 'Video',
        text: 'Text',
        pdf: 'PDF',
        playlist: 'Wiedergabeliste',
      },
      kindMany: {
        audio: 'Audio',
        image: 'Bilder',
        video: 'Videos',
        text: 'Texte',
        pdf: 'PDFs',
        playlist: 'Wiedergabelisten',
      },
      groupOne: {
        audio: 'Für deine Audiodatei',
        image: 'Für dein Bild',
        video: 'Für dein Video',
        text: 'Für deinen Text',
        pdf: 'Für dein PDF',
        playlist: 'Für deine Wiedergabeliste',
      },
      groupMany: {
        audio: 'Für deine {n} Audiodateien',
        image: 'Für deine {n} Bilder',
        video: 'Für deine {n} Videos',
        text: 'Für deine {n} Texte',
        pdf: 'Für deine {n} PDFs',
        playlist: 'Für deine {n} Wiedergabelisten',
      },
    },
    heroCellAlt: (index) => `Bild ${index + 1}`,
    germanOnly: '',
    modern: {
      eyebrow: 'Online-Tools · Kostenlos · Ohne Registrierung',
      heroImageAlt:
        'KodiniTools-Logo in der Mitte, verbunden mit vier Glasflächen für Audio, Bild, Text und Video',
      searchButton: 'Suchen',
      searchLabel: 'Tools suchen',
      catGroupLabel: 'Werkzeugkategorien',
      kicker: {
        audio: 'Musik, Podcasts und Aufnahmen',
        image: 'Fotos, Grafiken und Farben',
        media: 'Videos, Texte und PDFs',
        all: 'Gesamtübersicht',
        search: 'Tool-Suche',
      },
      mediaTitle: 'Video & Text',
      mediaDescription: 'Videos umwandeln, Texte schreiben und PDFs bearbeiten.',
      allTitle: 'Alle Tools',
      allDescription: 'Alle Werkzeuge auf einen Blick, kostenlos und ohne Registrierung.',
      showAll: 'Alle {n} {title} anzeigen',
      showAllTools: 'Alle {n} Tools anzeigen',
      video: {
        title: 'Was ist KodiniTools? 20 kostenlose Online-Tools ohne Abo und Anmeldung',
        play: 'Video abspielen',
        caption: 'Alle Tools kurz vorgestellt. Das Video lädt erst nach deinem Klick von YouTube.',
        link: 'Auf YouTube ansehen',
      },
      how: {
        title: 'So arbeitet KodiniTools – transparent und ohne Umwege',
        lead: 'Jedes Werkzeug auf kodinitools.com ist so gebaut, dass es deine Aufgabe ohne unnötige Hürden erledigt – mit klaren Regeln für deinen Datenschutz.',
        items: [
          {
            title: 'Im Browser (ohne Upload)',
            text: 'Viele Werkzeuge verarbeiten deine Dateien ausschließlich im Arbeitsspeicher deines Browsers. Deine Bilder, Texte oder Audiodateien verlassen zu keinem Zeitpunkt dein Gerät.',
          },
          {
            title: 'Hybrid & Server (DE)',
            text: 'Wenn bestimmte Formate oder große Dateien mehr Rechenleistung verlangen, übernimmt unser Server in Deutschland (DSGVO-konform) die Umwandlung. Deine Dateien werden verschlüsselt übertragen und nach der Verarbeitung automatisch wieder gelöscht.',
          },
          {
            title: 'Ohne Konto & ohne Abo',
            text: 'Du nutzt alle Werkzeuge direkt im Browser – ohne Registrierung, ohne fremde Wasserzeichen und ohne versteckte Bezahlschranken.',
          },
        ],
      },
      popular: {
        title: 'Beliebte Online-Werkzeuge',
        lead: 'Direkt im Browser, ohne Anmeldung:',
        links: [
          { label: 'Equalizer online', href: 'https://kodinitools.com/audioequalizer/' },
          { label: '19-Band-Equalizer', href: 'https://kodinitools.com/equaliser19/' },
          { label: 'Audio normalisieren', href: 'https://kodinitools.com/audionormalisierer/' },
          { label: 'Video konvertieren online', href: 'https://kodinitools.com/videokonverter/' },
          { label: 'Bilder konvertieren', href: 'https://kodinitools.com/bildkonverter/' },
          { label: 'Fotocollage erstellen', href: 'https://kodinitools.com/collagemaker/' },
        ],
        and: 'und',
        guideText: 'Unsicher, welches Bildformat passt? Lies unseren',
        guideLink: 'Bildformate-Vergleich',
        guideHref: '/blog/bildformat-waehlen/',
        blogText: 'Weitere Schritt-für-Schritt-Anleitungen und Praxis-Tipps findest du im',
        blogLink: 'Blog',
      },
      searchFor: 'Suche nach „{q}“',
      resultCount: '{n} Tools angezeigt',
      nav: {
        label: 'Hauptnavigation',
        tools: 'Tools',
        blog: 'Blog',
        tutorials: 'Tutorials',
        gallery: 'Galerie',
        faq: 'FAQ',
        about: 'Über mich',
        contact: 'Kontakt',
        donate: 'Spenden',
        footerLabel: 'Weitere Seiten',
        search: 'Suche öffnen',
        theme: 'Farbschema umschalten',
        language: 'Sprache wechseln',
        menuOpen: 'Menü öffnen',
        menuClose: 'Menü schließen',
      },
      footerTagline: 'Alle Rechte vorbehalten',
      imprint: 'Impressum',
      privacy: 'Datenschutz',
    },
  },
  en: {
    heroTitleFallback: 'Free Online Tools for Audio & Images',
    cta: 'Get Started',
    favoritesTitle: 'My Favorites',
    favoritesClearAll: 'Remove all',
    imageToolsTitle: 'Image Tools',
    favAdd: 'Add to favorites',
    favRemove: 'Remove from favorites',
    favTitle: 'Favorite',
    open: 'Open',
    catNavLabel: 'Tool categories',
    procLabel: { browser: 'In the browser', server: 'Server (Germany)', hybrid: 'Hybrid' },
    procFilterLabel: 'Filter tools by processing',
    procFilterAll: 'All',
    procNoResults: 'No tools in this selection.',
    workflows: {
      title: 'Workflows: combine tools',
      intro:
        'Many tasks take two or three steps. These chains show which tools to use one after the other.',
      hint: 'Download the result and select the file in the next step. No registration needed.',
    },
    palette: {
      trigger: 'Find a tool',
      keyHint: 'Ctrl K',
      keyHintMac: '⌘ K',
      title: 'Search tools',
      placeholder: 'Task, tool or format, e.g. “make louder”, “trim”, “HEX”',
      noResults: 'No tool found. Try another term or a file format.',
      favorites: 'Favorites',
      recent: 'Recently used',
      all: 'All tools',
      results: 'Results',
      help: '↑ ↓ select · Enter open · Esc close',
      close: 'Close',
    },
    dropzone: {
      region: 'Check a file and find matching tools',
      titleDesk: 'Drop a file here',
      titleMob: 'Which tool fits your file?',
      sub: 'We show you matching tools. Your file stays on your device.',
      pick: 'Choose file',
      veil: 'Release to see matching tools',
      busy: 'Checking file …',
      local: 'Nothing uploaded: the file was only checked in your browser.',
      found: '{n} matching tools found',
      more: 'More matching tools ({n})',
      less: 'Show less',
      close: 'Close',
      foot: 'In the tool, you select the file once more.',
      footDirect:
        'Tools marked “Opens with your file” take it over directly. For the others, you select it once more in the tool.',
      direct: 'Opens with your file',
      directFirst: 'Opens with your file “{name}” (one file at a time)',
      opening: 'Opening {name} with your file …',
      server: 'Runs on our server in Germany: the file is uploaded for this.',
      serverFor: 'For {ext}, the tool uploads the file to our server in Germany.',
      unknownTitle: 'We have no tool for this format',
      unknownBody: 'None of our tools can open “{name}”. Search for a format or browse all tools.',
      emptyTitle: 'The file is empty',
      emptyBody: '“{name}” has 0 bytes. Choose another file.',
      allTools: 'Browse all tools',
      other: 'Choose another file',
      files: '{n} files',
      skipped: 'No matching tool: {list}',
      kindOne: {
        audio: 'audio',
        image: 'image',
        video: 'video',
        text: 'text',
        pdf: 'PDF',
        playlist: 'playlist',
      },
      kindMany: {
        audio: 'audio',
        image: 'images',
        video: 'videos',
        text: 'texts',
        pdf: 'PDFs',
        playlist: 'playlists',
      },
      groupOne: {
        audio: 'For your audio file',
        image: 'For your image',
        video: 'For your video',
        text: 'For your text',
        pdf: 'For your PDF',
        playlist: 'For your playlist',
      },
      groupMany: {
        audio: 'For your {n} audio files',
        image: 'For your {n} images',
        video: 'For your {n} videos',
        text: 'For your {n} texts',
        pdf: 'For your {n} PDFs',
        playlist: 'For your {n} playlists',
      },
    },
    heroCellAlt: (index) => `Image ${index + 1}`,
    germanOnly: 'Page in German',
    modern: {
      eyebrow: 'Online tools · Free · No sign-up',
      heroImageAlt:
        'KodiniTools logo in the centre, connected to four glass panels for audio, image, text and video',
      searchButton: 'Search',
      searchLabel: 'Search tools',
      catGroupLabel: 'Tool categories',
      kicker: {
        audio: 'Music, podcasts and recordings',
        image: 'Photos, graphics and colors',
        media: 'Videos, text and PDFs',
        all: 'Overview',
        search: 'Tool search',
      },
      mediaTitle: 'Video & Text',
      mediaDescription: 'Convert videos, write text and edit PDFs.',
      allTitle: 'All Tools',
      allDescription: 'Every tool at a glance, free and without sign-up.',
      showAll: 'Show all {n} {title}',
      showAllTools: 'Show all {n} tools',
      video: {
        title: 'What is KodiniTools? 20 free online tools without subscription or sign-up',
        play: 'Play video',
        caption:
          'All tools at a glance (video in German). It only loads from YouTube after you click.',
        link: 'Watch on YouTube',
      },
      how: {
        title: 'How KodiniTools works – transparent and straightforward',
        lead: 'Every tool on kodinitools.com is built to get your task done without unnecessary hurdles – with clear rules for your privacy.',
        items: [
          {
            title: 'In the browser (no upload)',
            text: 'Many tools process your files only in your browser’s memory. Your images, texts or audio files never leave your device.',
          },
          {
            title: 'Hybrid & server (Germany)',
            text: 'When certain formats or large files need more computing power, our server in Germany (GDPR-compliant) takes over the conversion. Your files are transferred encrypted and deleted automatically after processing.',
          },
          {
            title: 'No account, no subscription',
            text: 'You use every tool right in your browser – no registration, no third-party watermarks and no hidden paywalls.',
          },
        ],
      },
      popular: {
        title: 'Popular online tools',
        lead: 'Right in your browser, no sign-up:',
        links: [
          { label: 'online equalizer', href: 'https://kodinitools.com/audioequalizer/?lang=en' },
          { label: '19-band equalizer', href: 'https://kodinitools.com/equaliser19/?lang=en' },
          { label: 'normalize audio', href: 'https://kodinitools.com/audionormalisierer/?lang=en' },
          {
            label: 'convert video online',
            href: 'https://kodinitools.com/videokonverter/?lang=en',
          },
          { label: 'convert images', href: 'https://kodinitools.com/bildkonverter/?lang=en' },
          { label: 'make a photo collage', href: 'https://kodinitools.com/collagemaker/?lang=en' },
        ],
        and: 'and',
        guideText: 'Not sure which image format to use? Read our',
        guideLink: 'image format comparison',
        guideHref: '/en/blog/choose-image-format/',
        blogText: 'More step-by-step guides and practical tips are on the',
        blogLink: 'blog',
      },
      searchFor: 'Searching for “{q}”',
      resultCount: '{n} tools shown',
      nav: {
        label: 'Main navigation',
        tools: 'Tools',
        blog: 'Blog',
        tutorials: 'Tutorials',
        gallery: 'Gallery',
        faq: 'FAQ',
        about: 'About',
        contact: 'Contact',
        donate: 'Donate',
        footerLabel: 'More pages',
        search: 'Open search',
        theme: 'Toggle color scheme',
        language: 'Switch language',
        menuOpen: 'Open menu',
        menuClose: 'Close menu',
      },
      footerTagline: 'All rights reserved',
      imprint: 'Legal Notice',
      privacy: 'Privacy Policy',
    },
  },
};
