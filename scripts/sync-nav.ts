// Schreibt die aus src/content/navigation.ts erzeugten Abschnitte (Links,
// Übersetzungstabelle) in public/partials/nav.html. Aufruf: npm run nav
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { syncNav } from '../partials-en-integration';

const file = resolve('public/partials/nav.html');
const before = readFileSync(file, 'utf-8');
const after = syncNav(before);
if (after === before) {
  console.log('public/partials/nav.html ist aktuell.');
} else {
  writeFileSync(file, after);
  console.log('public/partials/nav.html aktualisiert.');
}
