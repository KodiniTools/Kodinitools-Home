// Feste Texte der Seite „Tutorials“ (/tutorials/, /en/tutorials/).
// Die Videos selbst stehen in src/content/tutorials.ts.

import type { Lang } from './lang';

export const TUTORIALS_PATH: Record<Lang, string> = { de: '/tutorials/', en: '/en/tutorials/' };

export interface TutorialsPageText {
  title: string;
  description: string;
  breadcrumb: string;
  heading: string;
  lead: string;
  /** Hinweis zu YouTube (Laden erst nach Klick). */
  privacy: string;
  /** Liste der Videos (Screenreader). */
  listLabel: string;
  play: string;
  articleLink: string;
  /** Hinweis im Vorschaubild-Alt-Text. */
  posterAlt: string;
  toTop: string;
  back: string;
}

export const TUTORIALS_PAGE: Record<Lang, TutorialsPageText> = {
  de: {
    title: 'Video-Tutorials: KodiniTools Schritt für Schritt | KodiniTools',
    description:
      'Alle Video-Tutorials zu KodiniTools an einem Ort: Audio schneiden und normalisieren, Beat-Drop Marker setzen, mit dem Equalizer aufnehmen und eine PDF-Titelseite gestalten. Kostenlos, ohne Anmeldung.',
    breadcrumb: 'Tutorials',
    heading: 'Video-Tutorials',
    lead: 'Hier findest du alle Videos, die die KodiniTools Schritt für Schritt zeigen. Unter jedem Video führt ein Link zum ausführlichen Blogbeitrag und einer direkt zum Tool.',
    privacy:
      'Die Videos liegen auf unserem eigenen Server. Ein Video wird erst geladen, wenn du darauf klickst.',
    listLabel: 'Alle Video-Tutorials',
    play: 'Video abspielen',
    articleLink: 'Zum Blogbeitrag',
    posterAlt: 'Vorschaubild des Videos. Klick startet das Video.',
    toTop: 'Nach oben',
    back: 'Zurück zur Startseite',
  },
  en: {
    title: 'Video Tutorials: KodiniTools Step by Step | KodiniTools',
    description:
      'All KodiniTools video tutorials in one place: cut and normalize audio, set beat-drop markers, record with the equalizer and design a PDF front page. Free, no sign-up.',
    breadcrumb: 'Tutorials',
    heading: 'Video tutorials',
    lead: 'Here you will find every video that shows the KodiniTools step by step. All videos include English subtitles. Below each video, one link leads to the detailed blog post and one straight to the tool.',
    privacy: 'The videos are hosted on our own server. A video is only loaded when you click it.',
    listLabel: 'All video tutorials',
    play: 'Play video',
    articleLink: 'Read the blog post',
    posterAlt: 'Video preview image. Click to play the video.',
    toTop: 'Back to top',
    back: 'Back to home',
  },
};
