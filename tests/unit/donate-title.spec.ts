/**
 * Spenden-Seite: Titel bleiben unter 65 Zeichen (Bings SEO-Prüfung meldet längere,
 * "&" zählt als "&amp;").
 */
import { describe, expect, it } from 'vitest';
import { DONATE_PAGE } from '../../src/i18n/donate';

describe('Spenden-Titel', () => {
  it.each(['de', 'en'] as const)('%s: höchstens 65 Zeichen', (lang) => {
    const title = DONATE_PAGE[lang].title;
    expect(title.replace(/&/g, '&amp;').length).toBeLessThanOrEqual(65);
  });
});
