<template>
  <div class="panel" data-homelayoutpanel>
    <h2>Seiten-Layout <span class="lang-badge">DE + EN</span></h2>
    <p class="hint">
      <strong>Kompakt</strong> ordnet den Hero platzsparend an: auf dem Desktop Texte links und
      Banner bzw. Raster rechts, auf dem Handy kleiner mit den Feature-Buttons in einer wischbaren
      Zeile. Die Tool-Karten stehen in einem Raster, das sich der Breite anpasst; als
      <strong>Liste</strong> zeigen sie zusätzlich zwei Zeilen Beschreibung, das Popup mit der
      ganzen Beschreibung bleibt. Die <strong>Kategorie-Leiste</strong> unter dem Hero springt zu
      Audio, Bild und Diverse und bleibt beim Scrollen oben; ihr Suchfeld filtert die Karten.
      Sektionsmedien (Bild bzw. Video je Sektion) stehen auf dem Desktop oben, seitlich neben den
      Karten oder darunter, auf Handy und Tablet oben oder darunter, oder sie entfallen. Farben,
      Schriften, Texte und Medien bleiben wie eingestellt. Ausgeblendete Feature-Buttons nehmen im
      Kompakt-Layout keinen Platz ein, Verschiebungen des Hero-Mediums, der Hero-Texte und der
      Buttons wirken nur im klassischen Layout, die der Sektionsmedien im Kompakt-Layout nur auf dem
      Desktop bei „Oben“ oder „Unten“. Die Wirkung siehst du in der <strong>Vorschau</strong> der
      Seite.
    </p>
    <div class="ly-row" data-homelayout>
      <UiSegmentedControl
        :model-value="p.homeLayout"
        label="Seiten-Layout"
        size="sm"
        :options="LAYOUT_OPTIONS"
        @update:model-value="set('homeLayout', $event === 'compact' ? 'compact' : 'classic')"
      />
    </div>
    <div :class="['ly-row', { 'ly-dim': !compact }]">
      <UiSwitch
        :model-value="p.modernDesign"
        label="Modernes Design (neue Startseite nach Entwurf)"
        :disabled="!compact"
        title="Nur im Kompakt-Layout: neue Startseite mit eigener Navigation, Hero mit 3D-Logo, Suche, Reitern Audio/Bild/Video/Text und Listenkarten. Hero-Titel, Untertitel, Button, Vorteile und Tool-Karten kommen aus den bestehenden Texten; Laufband, Banner, Sektionsmedien, Filter, Strg+K und Workflows entfallen dort. Text zwischen *Sternchen* im Hero-Titel wird farbig hervorgehoben."
        data-moderndesign
        @update:model-value="set('modernDesign', $event)"
      />
    </div>
    <div :class="['ly-row', { 'ly-dim': !compact || !p.modernDesign }]">
      <UiSwitch
        :model-value="p.modernHeroImage"
        label="Hero-Bild statt 3D-Logo (modernes Design)"
        :disabled="!compact || !p.modernDesign"
        title="Nur im modernen Design: rechts im Hero das Bild „Werkbank“ statt der 3D-Logo-Kachel. Aus = 3D-Logo wie bisher."
        data-modernheroimage
        @update:model-value="set('modernHeroImage', $event)"
      />
    </div>
    <div :class="['ly-row', { 'ly-dim': !compact }]">
      <UiSwitch
        :model-value="p.heroMediaMobile"
        label="Banner bzw. Raster auf dem Handy zeigen"
        :disabled="!compact"
        title="Nur im Kompakt-Layout: Banner bzw. Raster auf Bildschirmen bis 640 px zeigen"
        data-heromediamobile
        @update:model-value="set('heroMediaMobile', $event)"
      />
    </div>
    <div :class="['ly-row', { 'ly-dim': !compact }]">
      <UiSelect
        :model-value="p.cardForm"
        label="Kartenform"
        size="sm"
        inline
        :disabled="!compact"
        :options="opts(CARD_FORM_LABEL)"
        title="Liste: Titel mit zwei Zeilen Beschreibung, auf dem Handy einspaltig. Kachel: wie im klassischen Layout. Beide zeigen beim Überfahren das Popup mit der Beschreibung."
        data-cardform
        @update:model-value="set('cardForm', $event === 'tile' ? 'tile' : 'list')"
      />
      <UiSelect
        :model-value="p.cardWidth"
        label="Kartenbreite"
        size="sm"
        inline
        :disabled="!compact"
        :options="opts(CARD_WIDTH_LABEL)"
        title="Mindestbreite einer Karte; das Raster setzt so viele Spalten, wie Platz haben."
        data-cardwidth
        @update:model-value="set('cardWidth', pickKey(CARD_WIDTH_LABEL, $event, 'medium'))"
      />
    </div>
    <div :class="['ly-row', { 'ly-dim': !compact }]">
      <UiSwitch
        :model-value="p.catBar"
        label="Kategorie-Leiste"
        :disabled="!compact"
        title="Sprunglinks zu Audio, Bild und Diverse; bleibt beim Scrollen unter der Navigation stehen."
        data-catbar
        @update:model-value="set('catBar', $event)"
      />
      <UiSwitch
        :model-value="p.catSearch"
        label="Suche in der Leiste"
        :disabled="!compact || !p.catBar"
        title="Suchfeld in der Kategorie-Leiste; filtert die Karten nach Titel und Beschreibung."
        data-catsearch
        @update:model-value="set('catSearch', $event)"
      />
    </div>
    <div :class="['ly-row', { 'ly-dim': !compact }]">
      <UiSelect
        :model-value="p.mediaPosDesktop"
        label="Sektionsmedien Desktop"
        size="sm"
        inline
        :disabled="!compact"
        :options="opts(MEDIA_POS_DESKTOP_LABEL)"
        title="Lage von Bild bzw. Video einer Sektion zu ihren Karten ab 1024 px Breite."
        data-mediaposdesktop
        @update:model-value="
          set('mediaPosDesktop', pickKey(MEDIA_POS_DESKTOP_LABEL, $event, 'side'))
        "
      />
      <UiSelect
        :model-value="p.mediaPosMobile"
        label="Sektionsmedien Handy/Tablet"
        size="sm"
        inline
        :disabled="!compact"
        :options="opts(MEDIA_POS_MOBILE_LABEL)"
        title="Lage von Bild bzw. Video einer Sektion zu ihren Karten unter 1024 px Breite (Handy und Tablet)."
        data-mediaposmobile
        @update:model-value="
          set('mediaPosMobile', pickKey(MEDIA_POS_MOBILE_LABEL, $event, 'bottom'))
        "
      />
    </div>
    <h3 class="ly-sub">Verarbeitung der Tools <span class="lang-badge">DE + EN</span></h3>
    <p class="hint">
      Die <strong>Plakette</strong> zeigt auf jeder Karte, wo die Dateien verarbeitet werden: im
      Browser, auf dem Server in Deutschland oder beides (Hybrid, mit kurzer Erklärung beim
      Überfahren). Die <strong>Filter</strong> unter der Navigation blenden Karten nach dieser
      Verarbeitung aus. Beides wirkt in jedem Layout und ist anfangs aus.
    </p>
    <div class="ly-row">
      <UiSwitch
        :model-value="p.toolBadge"
        label="Plakette „Browser / Server / Hybrid“"
        title="Zeigt auf jeder Tool-Karte, wo die Dateien verarbeitet werden."
        data-toolbadge
        @update:model-value="set('toolBadge', $event)"
      />
      <UiSwitch
        :model-value="p.toolFilter"
        label="Filter nach Verarbeitung"
        title="Chips „Alle / Im Browser / Server / Hybrid“ vor den Tool-Sektionen."
        data-toolfilter
        @update:model-value="set('toolFilter', $event)"
      />
    </div>
    <h3 class="ly-sub">Suche (Strg + K) <span class="lang-badge">DE + EN</span></h3>
    <p class="hint">
      Die Schaltfläche <strong>Tool finden</strong> unter dem Hero öffnet ein Such-Overlay, auch per
      <kbd>Strg</kbd> + <kbd>K</kbd> bzw. <kbd>⌘</kbd> + <kbd>K</kbd>. Es findet Tools nach Name,
      Aufgabe („lauter machen“, „schneiden“) und Dateiformat und zeigt ohne Eingabe Favoriten und
      zuletzt genutzte Tools. Die Suchbegriffe stehen im Tool-Katalog
      (<code>src/content/toolCatalog.ts</code>). Wirkt in jedem Layout und ist anfangs aus.
    </p>
    <div class="ly-row">
      <UiSwitch
        :model-value="p.cmdPalette"
        label="Suche mit Strg + K"
        title="Schaltfläche „Tool finden“ unter dem Hero und Such-Overlay."
        data-cmdpalette
        @update:model-value="set('cmdPalette', $event)"
      />
    </div>
    <h3 class="ly-sub">Workflows <span class="lang-badge">DE + EN</span></h3>
    <p class="hint">
      Ein Abschnitt unter den Tool-Sektionen zeigt vier fertige Ketten, die Tools nacheinander
      verbinden (zum Beispiel Audio Konverter → Audio Normalizer → Audio Visualizer). Jeder Schritt
      verlinkt auf das Tool; die Datei wird dort neu gewählt. Ketten und Texte stehen im
      Tool-Katalog (<code>src/content/toolCatalog.ts</code>). Ausgeblendete Tool-Karten entfallen
      auch in den Ketten. Wirkt in jedem Layout und ist anfangs aus.
    </p>
    <div class="ly-row">
      <UiSwitch
        :model-value="p.workflows"
        label="Abschnitt „Workflows“"
        title="Zeigt die Tool-Ketten unter den Tool-Sektionen."
        data-workflows
        @update:model-value="set('workflows', $event)"
      />
    </div>
    <h3 class="ly-sub">Dropzone im Hero <span class="lang-badge">DE + EN</span></h3>
    <p class="hint">
      Nur im modernen Design: Unter dem Hero-Untertitel steht ein Feld „Datei hier ablegen“ mit der
      Schaltfläche <strong>Datei wählen</strong>. Der Browser erkennt Dateiart, Größe, Dauer und
      Pixelmaße und schlägt passende Tools vor. Die Datei wird dabei nicht hochgeladen; im Tool
      wählt man sie noch einmal aus. Welche Formate ein Tool annimmt, steht im Tool-Katalog
      (<code>src/content/toolCatalog.ts</code>, Feld <code>drop</code>). Ausgeblendete Tool-Karten
      entfallen auch als Vorschlag. Anfangs aus.
    </p>
    <div class="ly-row">
      <UiSwitch
        :model-value="p.dropzone"
        label="Dropzone im Hero"
        title="Datei ablegen oder wählen, passende Tools sehen (nur modernes Design)."
        data-dropzone
        @update:model-value="set('dropzone', $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { UiSegmentedControl, UiSelect, UiSwitch } from '../../components/ui';
import {
  CARD_FORM_LABEL,
  CARD_WIDTH_LABEL,
  MEDIA_POS_DESKTOP_LABEL,
  MEDIA_POS_MOBILE_LABEL,
  pageToast,
  type PageKey,
  type PageSettings,
} from './layoutData';
import { useLayout } from './useLayout';

/**
 * Panel „Seiten-Layout“ (global für DE + EN, wie `pageLayoutPanelHtml` in
 * `public/layout.ts`): Klassisch/Kompakt und die Kompakt-Optionen.
 */
const { view, setPage, toast } = useLayout();
const p = computed(() => view.value.page);
const compact = computed(() => p.value.homeLayout === 'compact');

const LAYOUT_OPTIONS = [
  { value: 'classic', label: 'Klassisch' },
  { value: 'compact', label: 'Kompakt' },
];
const opts = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));
function pickKey<T extends string>(labels: Record<T, string>, v: unknown, def: T): T {
  return Object.prototype.hasOwnProperty.call(labels, String(v)) ? (String(v) as T) : def;
}
function set<K extends PageKey>(key: K, v: PageSettings[K]) {
  if (p.value[key] === v) return;
  setPage(key, v);
  toast(pageToast(key, v));
}
</script>

<style scoped>
.ly-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--ds-space-2) var(--ds-space-5);
  margin-top: var(--ds-space-2);
}
.ly-dim {
  opacity: 0.5;
}
.ly-sub {
  margin: var(--ds-space-5) 0 0;
  font-size: 1rem;
}
</style>
