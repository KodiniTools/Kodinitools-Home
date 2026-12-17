// Texte der Seite „Über mich“ (/ueber-mich/, /en/about/).

import type { Lang } from './lang';
import { BLOG_INDEX_PATH } from './blog-index';
import { DONATE_PATH } from './donate';
import { FAQ_PATH } from './faq';
import { CONTACT_URL } from './imprint';

export const ABOUT_PATH: Record<Lang, string> = { de: '/ueber-mich/', en: '/en/about/' };

/** Porträt (640×800, WebP mit transparentem Hintergrund) in public/image/. */
export const ABOUT_PHOTO = {
  src: '/image/dinko-ramic-portrait.webp',
  width: 640,
  height: 800,
} as const;

/** KodiniTools-Logo neben der Überschrift (256×256, WebP mit transparentem Hintergrund). */
export const ABOUT_LOGO = {
  src: '/image/logo-kodinitools-blau.webp',
  width: 256,
  height: 256,
} as const;

/** Name der Person für Bild-Alt und strukturierte Daten (wie im Impressum). */
export const ABOUT_PERSON = 'Dinko Ramic';

/** Bildunterschrift unter dem Porträt (Schreibweise mit ć). */
export const ABOUT_CAPTION = 'Dinko Ramić';

/** Blog-Artikel zur Philosophie (Slugs in src/content/blog/<lang>/). */
export const ABOUT_PHILOSOPHY_SLUG: Record<Lang, string> = {
  de: 'schluss-mit-abo-wahnsinn',
  en: 'end-of-subscription-madness',
};

/** Ziele der „Nächste Schritte“-Links unter der Karte, je Sprache. */
export const ABOUT_NEXT_HREF: Record<Lang, Record<AboutNextKey, string>> = {
  de: {
    philosophy: `${BLOG_INDEX_PATH.de}${ABOUT_PHILOSOPHY_SLUG.de}/`,
    faq: FAQ_PATH.de,
    donate: DONATE_PATH.de,
    contact: CONTACT_URL,
  },
  en: {
    philosophy: `${BLOG_INDEX_PATH.en}${ABOUT_PHILOSOPHY_SLUG.en}/`,
    faq: FAQ_PATH.en,
    donate: DONATE_PATH.en,
    contact: CONTACT_URL,
  },
};

export type AboutNextKey = 'philosophy' | 'faq' | 'donate' | 'contact';

export interface AboutNextLink {
  key: AboutNextKey;
  label: string;
  hint: string;
}

export interface AboutPage {
  title: string;
  description: string;
  breadcrumb: string;
  heading: string;
  photoAlt: string;
  paragraphs: string[];
  /** Kontakt-Hinweis am Ende der Karte; `link` wird auf das Kontaktformular verlinkt. */
  contact: { before: string; link: string; after: string };
  /** Überschrift und Links „Nächste Schritte“ unter der Karte (Reihenfolge = Anzeige). */
  nextHeading: string;
  next: AboutNextLink[];
  back: string;
}

export const ABOUT_PAGE: Record<Lang, AboutPage> = {
  de: {
    title: 'Über mich | KodiniTools',
    description:
      'Wer steckt hinter KodiniTools? Dinko, Elektrotechniker aus der Schweiz, baut kostenlose und datenschutzfreundliche Browser-Tools ohne Konto, Abo und Tracking.',
    breadcrumb: 'Über mich',
    heading: 'Wer steckt hinter KodiniTools?',
    photoAlt: 'Dinko Ramic, Entwickler von KodiniTools',
    paragraphs: [
      'Hallo, ich bin Dinko – gelernter Elektrotechniker aus der Schweiz und leidenschaftlicher „Vibe Coder“. Ich bin kein klassischer Informatiker, sondern ein Macher, der Werkzeuge baut, die im Alltag einfach funktionieren müssen.',
      'KodiniTools entstand aus einem einfachen Wunsch: Ich war es leid, für jede kleine Audio-, Bild- oder Video-Aufgabe ein Konto anlegen, ein Abo abschließen oder meine privaten Dateien auf fremde Server ohne klare Datenschutzregeln hochladen zu müssen. Mithilfe moderner KI-Entwicklung habe ich deshalb diese Sammlung aus kostenlosen, schlanken und datenschutzfreundlichen Browser-Tools geschaffen. Viele Werkzeuge laufen direkt lokal auf deinem Gerät – und wenn doch einmal Serverleistung nötig ist, geschieht dies DSGVO-konform auf Servern in Deutschland. Kein Tracking, keine Bezahlschranken, einfach nützliche Technik.',
    ],
    contact: {
      before:
        'Wenn dir ein Fehler auffällt oder du eine Idee für ein neues Werkzeug hast, schreib mir einfach über das ',
      link: 'Kontaktformular',
      after: '.',
    },
    nextHeading: 'Wie geht es weiter?',
    next: [
      { key: 'philosophy', label: 'Meine Philosophie', hint: 'Warum die Tools kostenlos bleiben' },
      { key: 'faq', label: 'Häufige Fragen', hint: 'Antworten rund um die Tools' },
      { key: 'donate', label: 'Unterstützen', hint: 'KodiniTools mit einer Spende fördern' },
      { key: 'contact', label: 'Kontakt', hint: 'Fehler melden oder Ideen schicken' },
    ],
    back: 'Zurück zur Startseite',
  },
  en: {
    title: 'About | KodiniTools',
    description:
      'Who is behind KodiniTools? Dinko, an electrical technician based in Switzerland, builds free, privacy-first browser tools with no accounts, subscriptions or tracking.',
    breadcrumb: 'About',
    heading: 'Who is behind KodiniTools?',
    photoAlt: 'Dinko Ramic, developer of KodiniTools',
    paragraphs: [
      'Hi, I’m Dinko – a trained electrical technician based in Switzerland and a passionate "Vibe Coder." I’m not a formally trained computer scientist; I’m a builder who believes tools should simply work without unnecessary hurdles.',
      'KodiniTools started with a simple frustration: having to create accounts, pay for subscriptions, or upload private files to third-party servers with unclear privacy rules just to convert an audio track or resize an image. Using modern AI-assisted development, I built this suite of free, lightweight, and privacy-first browser utilities. Most tools run directly on your device, and whenever server processing is required, it runs strictly on GDPR-compliant servers in Germany. No tracking, no paywalls—just practical engineering.',
    ],
    contact: {
      before: 'If you spot a bug or have an idea for a new tool, just send me a message via the ',
      link: 'contact form',
      after: '.',
    },
    nextHeading: 'Where to go next',
    next: [
      { key: 'philosophy', label: 'My philosophy', hint: 'Why the tools stay free' },
      { key: 'faq', label: 'FAQ', hint: 'Answers about the tools' },
      { key: 'donate', label: 'Support', hint: 'Help KodiniTools with a donation' },
      { key: 'contact', label: 'Contact', hint: 'Report a bug or share an idea' },
    ],
    back: 'Back to the homepage',
  },
};
