// FAQ und Spendenseite (DE) sprechen durchgehend mit „du“ (Kodini 16.12.2026).
import { describe, it, expect } from 'vitest';
import de from '../../src/locales/de.json';
import { DONATE_PAGE } from '../../src/i18n/donate';
import { FAQ_PAGE } from '../../src/i18n/faq';

const SIE = /\b(Sie|Ihre?[nmrs]?|Ihnen)\b/;

function strings(o: unknown): string[] {
  if (typeof o === 'string') return [o];
  if (Array.isArray(o)) return o.flatMap(strings);
  if (o && typeof o === 'object') return Object.values(o).flatMap(strings);
  return [];
}

describe('Du-Form auf Unterseiten', () => {
  it('FAQ: Titel, Fragen, Antworten und Meta ohne Sie-Form', () => {
    for (const s of strings([de.faq, FAQ_PAGE.de])) expect(s).not.toMatch(SIE);
  });

  it('Spenden: Überschriften, Texte, Buttons und Meta ohne Sie-Form', () => {
    for (const s of strings(DONATE_PAGE.de)) expect(s).not.toMatch(SIE);
  });
});
