<script setup lang="ts">
/**
 * Dropzone im Hero der modernen Startseite (Vue-Island, client:idle).
 *
 * - Server-gerendert wird nur die Box mit „Datei wählen“ (natives <input type="file">,
 *   öffnet den Dateidialog auch vor der Hydration). Das Ergebnis entsteht erst im Browser.
 * - Gelesen werden nur Name, Größe, MIME-Typ und lokal Dauer bzw. Pixelmaße. Kein Upload.
 * - Tools mit `handoff` im Katalog bekommen die Datei direkt (IndexedDB, siehe handoff.ts).
 *   Bei allen anderen, bei Strg/Cmd/Mittelklick und wenn das Ablegen scheitert, öffnet der
 *   normale Link das Tool, dort wird die Datei neu gewählt.
 * - Ziehen irgendwo auf der Seite zeigt einen Hinweis über die ganze Fläche.
 * - Kein Teleport (Hydration gegen body, siehe CommandPalette.vue).
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type { DropzoneUi } from '../../i18n/home-ui';
import { handoffUrl, openUrl, writeHandoffWithTimeout } from './handoff';
import {
  acceptedBy,
  extOf,
  fill,
  formatDuration,
  formatSize,
  kindOf,
  suggest,
  type DropFile,
  type DropResult,
  type DropTool,
} from './match';

const props = defineProps<{
  lang: 'de' | 'en';
  texts: DropzoneUi;
  tools: DropTool[];
  procLabel: Record<'browser' | 'server' | 'hybrid', string>;
}>();

/** Sichtbare Vorschläge je Gruppe, der Rest ist aufklappbar. */
const TOP = 3;

type View =
  | { type: 'busy' }
  | { type: 'error'; title: string; body: string }
  | { type: 'result'; title: string; meta: string; result: DropResult };

const view = ref<View | null>(null);
const over = ref(false);
const expanded = ref<Record<string, boolean>>({});
const status = ref('');
const input = ref<HTMLInputElement | null>(null);
const root = ref<HTMLElement | null>(null);
/** Zuletzt geprüfte Dateien (nicht reaktiv, nur für die Übergabe). */
let picked: File[] = [];
/** Schlüssel des Tools, das gerade mit der Datei geöffnet wird. */
const opening = ref('');
let depth = 0;
let run = 0;

const t = computed(() => props.texts);

function close(): void {
  view.value = null;
  status.value = '';
  input.value?.focus();
}

/** Dauer (Audio/Video) oder Pixelmaße (Bild) lokal lesen; Fehler = Angabe entfällt. */
function mediaDuration(file: File, tag: 'audio' | 'video'): Promise<number | null> {
  return new Promise((resolve) => {
    const el = document.createElement(tag);
    const url = URL.createObjectURL(file);
    let done = false;
    const finish = (v: number | null) => {
      if (done) return;
      done = true;
      URL.revokeObjectURL(url);
      el.removeAttribute('src');
      resolve(v);
    };
    el.preload = 'metadata';
    el.onloadedmetadata = () => finish(Number.isFinite(el.duration) ? el.duration : null);
    el.onerror = () => finish(null);
    window.setTimeout(() => finish(null), 4000);
    el.src = url;
  });
}

async function readMeta(file: File, kind: DropFile['kind']): Promise<string[]> {
  try {
    if (kind === 'audio' || kind === 'video') {
      const d = await mediaDuration(file, kind);
      return d ? [`${formatDuration(d)} min`] : [];
    }
    if (kind === 'image' && 'createImageBitmap' in window) {
      const bmp = await createImageBitmap(file);
      const dims = `${bmp.width} × ${bmp.height} px`;
      bmp.close();
      return [dims];
    }
  } catch {
    // z. B. HEIC oder TIFF: der Browser kann sie nicht lesen, Maße entfallen.
  }
  return [];
}

async function analyze(list: FileList | File[]): Promise<void> {
  const raw = [...list];
  if (!raw.length) return;
  const id = ++run;
  picked = raw;
  opening.value = '';
  expanded.value = {};
  view.value = { type: 'busy' };
  const files: DropFile[] = raw.map((f) => ({
    name: f.name,
    size: f.size,
    ext: extOf(f.name),
    kind: kindOf(f.name, f.type),
  }));
  const result = suggest(files, props.tools);
  const first = files[0];
  const rawFirst = raw[0];
  if (!first || !rawFirst) return;

  if (!result.groups.length) {
    const empty = files.length === 1 && first.size === 0;
    view.value = {
      type: 'error',
      title: empty ? t.value.emptyTitle : t.value.unknownTitle,
      body: fill(empty ? t.value.emptyBody : t.value.unknownBody, {
        name: first.ext && files.length === 1 ? `.${first.ext}` : first.name,
      }),
    };
    status.value = view.value.title;
    return;
  }

  let title: string;
  const meta: string[] = [];
  if (files.length === 1) {
    title = first.name;
    meta.push(first.ext.toUpperCase(), formatSize(first.size, props.lang));
    meta.push(...(await readMeta(rawFirst, first.kind)));
  } else {
    title = fill(t.value.files, { n: files.length });
    const counts = new Map<string, number>();
    for (const f of files) {
      if (f.kind) counts.set(f.kind, (counts.get(f.kind) ?? 0) + 1);
    }
    const parts = [...counts].map(([k, n]) => {
      const kind = k as keyof DropzoneUi['kindOne'];
      return `${n} ${n === 1 ? t.value.kindOne[kind] : t.value.kindMany[kind]}`;
    });
    const total = files.reduce((s, f) => s + f.size, 0);
    meta.push([...parts].join(', '), formatSize(total, props.lang));
  }
  if (id !== run) return; // inzwischen neue Datei gewählt
  view.value = { type: 'result', title, meta: meta.filter(Boolean).join(' · '), result };
  const n = new Set(result.groups.flatMap((g) => g.items.map((i) => i.tool.key))).size;
  status.value = fill(t.value.found, { n });
}

function groupTitle(kind: keyof DropzoneUi['groupOne'], count: number): string {
  return count === 1 ? t.value.groupOne[kind] : fill(t.value.groupMany[kind], { n: count });
}

function noteOf(item: { tool: DropTool; serverExt: string }): string {
  if (item.serverExt) return fill(t.value.serverFor, { ext: item.serverExt });
  if (item.tool.proc === 'server') return t.value.server;
  return item.tool.proc === 'hybrid' ? item.tool.note : '';
}

const hasDirect = computed(
  () =>
    view.value?.type === 'result' &&
    view.value.result.groups.some((g) => g.items.some((i) => i.tool.handoff)),
);

/** Hinweis am Tool; nimmt es weniger Dateien an als gewählt, steht der Name der ersten dabei. */
function directText(tool: DropTool): string {
  if (opening.value === tool.key) return fill(t.value.opening, { name: tool.title });
  const files = acceptedBy(tool, picked);
  return files.length > (tool.handoff?.max ?? Infinity)
    ? fill(t.value.directFirst, { name: files[0]?.name ?? '' })
    : t.value.direct;
}

/** Link-Klick: Datei für das Tool ablegen und mit ?source=startseite öffnen, sonst normaler Link. */
async function onOpen(e: MouseEvent, tool: DropTool): Promise<void> {
  const target = tool.handoff;
  if (!target || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const files = acceptedBy(tool, picked).slice(0, target.max);
  if (!files.length || typeof indexedDB === 'undefined') return;
  e.preventDefault();
  if (opening.value) return;
  opening.value = tool.key;
  status.value = fill(t.value.opening, { name: tool.title });
  let url = tool.link;
  try {
    await writeHandoffWithTimeout(files, target.channel);
    url = handoffUrl(tool.link, target, files.length, window.location.href);
  } catch (err) {
    console.warn('[Dropzone] Übergabe nicht möglich, normaler Link:', err);
  }
  openUrl(url);
}

function onPick(): void {
  const el = input.value;
  if (el?.files?.length) void analyze(el.files);
  if (el) el.value = '';
}

const hasFiles = (e: DragEvent) => !!e.dataTransfer && [...e.dataTransfer.types].includes('Files');

function onDragEnter(e: DragEvent): void {
  if (!hasFiles(e)) return;
  depth++;
  over.value = true;
}
function onDragLeave(): void {
  depth = Math.max(0, depth - 1);
  if (!depth) over.value = false;
}
function onDragOver(e: DragEvent): void {
  if (hasFiles(e)) e.preventDefault();
}
function onDrop(e: DragEvent): void {
  if (!hasFiles(e)) return;
  e.preventDefault();
  depth = 0;
  over.value = false;
  if (e.dataTransfer?.files.length) {
    void analyze(e.dataTransfer.files);
    root.value?.scrollIntoView({ block: 'nearest' });
  }
}
function onKey(e: KeyboardEvent): void {
  if (e.key === 'Escape' && view.value) close();
}
/** Zurück aus dem Tool (bfcache): Ladezustand zurücksetzen. */
function onPageShow(): void {
  opening.value = '';
}
function onDocClick(e: MouseEvent): void {
  if (!view.value || window.innerWidth <= 600) return;
  if (root.value && e.target instanceof Node && !root.value.contains(e.target)) {
    view.value = null;
    status.value = '';
  }
}

onMounted(() => {
  window.addEventListener('dragenter', onDragEnter);
  window.addEventListener('dragleave', onDragLeave);
  window.addEventListener('dragover', onDragOver);
  window.addEventListener('drop', onDrop);
  document.addEventListener('keydown', onKey);
  document.addEventListener('click', onDocClick);
  window.addEventListener('pageshow', onPageShow);
  // Vor der Hydration gewählte Datei nachholen.
  if (input.value?.files?.length) onPick();
});
onBeforeUnmount(() => {
  window.removeEventListener('dragenter', onDragEnter);
  window.removeEventListener('dragleave', onDragLeave);
  window.removeEventListener('dragover', onDragOver);
  window.removeEventListener('drop', onDrop);
  document.removeEventListener('keydown', onKey);
  document.removeEventListener('click', onDocClick);
  window.removeEventListener('pageshow', onPageShow);
});
</script>

<template>
  <section ref="root" class="kdz" :class="{ 'is-over': over }" :aria-label="t.region">
    <div class="kdz-box">
      <span class="kdz-ico" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <path d="M17 8l-5-5-5 5" />
          <path d="M12 3v12" />
        </svg>
      </span>
      <div class="kdz-txt">
        <p class="kdz-title">
          <span class="kdz-desk">{{ t.titleDesk }}</span
          ><span class="kdz-mob">{{ t.titleMob }}</span>
        </p>
        <p class="kdz-sub">{{ t.sub }}</p>
      </div>
      <input
        id="kdz-input"
        ref="input"
        class="kdz-input"
        type="file"
        multiple
        :aria-label="t.pick"
        @change="onPick"
      />
      <label class="kdz-pick kt-btn-gold" for="kdz-input" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6" />
        </svg>
        <span>{{ t.pick }}</span>
      </label>
    </div>
    <p class="mh-sr-only" role="status" aria-live="polite">{{ status }}</p>

    <div v-if="view" class="kdz-panel">
      <p v-if="view.type === 'busy'" class="kdz-busy">{{ t.busy }}</p>

      <template v-else-if="view.type === 'error'">
        <div class="kdz-head kdz-err">
          <span class="kdz-ico" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24">
              <path d="M12 9v4M12 17h.01" />
              <path
                d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"
              />
            </svg>
          </span>
          <div class="kdz-file">
            <h2>{{ view.title }}</h2>
          </div>
          <button type="button" class="kdz-close" :aria-label="t.close" @click="close">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <p class="kdz-meta">{{ view.body }}</p>
        <div class="kdz-actions">
          <a class="kdz-sec" href="#tools" @click="view = null">{{ t.allTools }}</a>
          <label class="kdz-sec" for="kdz-input">{{ t.other }}</label>
        </div>
      </template>

      <template v-else>
        <div class="kdz-head">
          <span class="kdz-ico" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <path d="M14 2v6h6" />
            </svg>
          </span>
          <div class="kdz-file">
            <h2>{{ view.title }}</h2>
            <p class="kdz-meta">{{ view.meta }}</p>
          </div>
          <button type="button" class="kdz-close" :aria-label="t.close" @click="close">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <p class="kdz-local">
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <span>{{ t.local }}</span>
        </p>
        <div v-for="g in view.result.groups" :key="g.kind" class="kdz-group">
          <h3>{{ groupTitle(g.kind, g.count) }}</h3>
          <ul class="kdz-list">
            <li
              v-for="item in expanded[g.kind] ? g.items : g.items.slice(0, TOP)"
              :key="item.tool.key"
              class="kdz-item"
            >
              <a
                :href="item.tool.link"
                :aria-busy="opening === item.tool.key ? 'true' : undefined"
                @click="onOpen($event, item.tool)"
              >
                <span class="mh-icon" aria-hidden="true">
                  <img v-if="item.tool.svg" :src="item.tool.svg" alt="" width="26" height="26" />
                  <svg v-else width="26" height="26">
                    <use :href="`#mhi-${item.tool.icon}`" />
                  </svg>
                </span>
                <span class="kdz-item-txt">
                  <span class="kdz-item-name"
                    >{{ item.tool.title
                    }}<span class="kdz-proc">{{ procLabel[item.tool.proc] }}</span></span
                  >
                  <span class="kdz-item-act">{{ item.tool.action }}</span>
                  <span v-if="item.tool.handoff" class="kdz-item-direct">{{
                    directText(item.tool)
                  }}</span>
                  <span v-if="noteOf(item)" class="kdz-item-note">{{ noteOf(item) }}</span>
                </span>
                <span class="kdz-open" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </span>
              </a>
            </li>
          </ul>
          <button
            v-if="g.items.length > TOP"
            type="button"
            class="kdz-more"
            :aria-expanded="expanded[g.kind] ? 'true' : 'false'"
            @click="expanded = { ...expanded, [g.kind]: !expanded[g.kind] }"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <path :d="expanded[g.kind] ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'" />
            </svg>
            <span>{{ expanded[g.kind] ? t.less : fill(t.more, { n: g.items.length - TOP }) }}</span>
          </button>
        </div>
        <p v-if="view.result.skipped.length" class="kdz-meta kdz-skipped">
          {{ fill(t.skipped, { list: view.result.skipped.map((f) => f.name).join(', ') }) }}
        </p>
        <p class="kdz-foot">{{ hasDirect ? t.footDirect : t.foot }}</p>
      </template>
    </div>

    <div v-if="over" class="kdz-veil" aria-hidden="true">
      <div>{{ t.veil }}</div>
    </div>
  </section>
</template>
