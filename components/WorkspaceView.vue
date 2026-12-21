<script setup lang="ts">
import { computed, ref } from 'vue';
import { browser } from 'wxt/browser';
import {
  AppWindow, ArrowLeft, ArrowRightLeft, Bookmark, Check, ChevronRight, Ellipsis, ExternalLink, Plus, Trash2, X, Pencil, Unlink,
} from '@lucide/vue';
import LinkRow from './LinkRow.vue';
import InlineEdit from './InlineEdit.vue';
import { boundId, store, windowOf, type Tab } from '@/composables/store';
import { attempt, toast } from '@/composables/toast';
import { acceptsLinks, dragging, endDrag, readDrop, startDrag } from '@/composables/dnd';
import { call } from '@/utils/rpc';
import { COLORS, type Collection, type Link, type Workspace } from '@/utils/types';

const props = defineProps<{ ws: Workspace; narrow: boolean }>();
const emit = defineEmits<{ back: [] }>();

const here = computed(() => boundId.value === props.ws.id);
const otherWindow = computed(() => (here.value ? null : windowOf(props.ws.id)));
const tabCount = computed(() => (here.value ? store.liveTabs.length : props.ws.tabs.length));
const linkCount = computed(() => props.ws.collections.reduce((n, c) => n + c.links.length, 0));
const editingTitle = ref(false);
const editingColl = ref<string | null>(null);

const status = computed(() => {
  if (here.value) return 'Open in this window';
  if (otherWindow.value !== null) return 'Open in another window';
  if (!props.ws.openedAt) return 'Not opened yet';
  return `Last opened ${ago(props.ws.openedAt)}`;
});
function ago(t: number) {
  const m = Math.round((Date.now() - t) / 60000);
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  if (m < 60) return rtf.format(-m, 'minute');
  if (m < 1440) return rtf.format(-Math.round(m / 60), 'hour');
  return rtf.format(-Math.round(m / 1440), 'day');
}

async function switchHere() {
  const r = await attempt(() => call<{ rescued?: string }>('switchTo', store.windowId, props.ws.id));
  if (r?.rescued) toast(`Your unsaved tabs were kept as "${r.rescued}".`);
}
const setColor = (color: number) => call('updateWorkspace', props.ws.id, { color });
const folder = computed(() => store.state.folders.find((f) => f.id === props.ws.folderId) ?? null);
const pad = (n: number) => String(n).padStart(2, '0');

async function remove() {
  menu.value?.hidePopover();
  const name = await attempt(() => call<string>('deleteWorkspace', props.ws.id));
  if (name) toast(`Deleted "${name}".`, { action: { label: 'Undo', run: () => call('undo') } });
  emit('back');
}
const moveTo = (folderId: string | null) => {
  menu.value?.hidePopover();
  attempt(() => call('updateWorkspace', props.ws.id, { folderId }));
};

// ---- popover menu, positioned under its button ----
const menu = ref<HTMLElement>();
const menuBtn = ref<HTMLElement>();
function placeMenu(e: Event) {
  if ((e as ToggleEvent).newState !== 'open' || !menu.value || !menuBtn.value) return;
  const r = menuBtn.value.getBoundingClientRect();
  menu.value.style.top = `${r.bottom + 4}px`;
  menu.value.style.right = `${Math.max(8, innerWidth - r.right)}px`;
}

// ---- tabs and links ----
async function activate(t: Tab) {
  if (t.id) await browser.tabs.update(t.id, { active: true });
}
const closeTab = (t: Tab) => t.id && browser.tabs.remove(t.id);
async function saveTab(t: Tab, collId: string | null = null) {
  const name = await attempt(() => call<string>('saveLink', props.ws.id, collId, { url: t.url!, title: t.title || t.url!, icon: t.favIconUrl }));
  if (name) toast(`Saved to ${name}.`);
}
function openLink(l: Link, e: MouseEvent) {
  if (e.button === 1 || e.metaKey || e.ctrlKey) browser.tabs.create({ url: l.url, active: false, windowId: store.windowId });
  else attempt(() => call('openUrl', l.url, store.windowId));
}
async function removeLink(collId: string | null, l: Link) {
  await attempt(() => call('removeLink', props.ws.id, collId, l.id));
  toast(`Removed "${l.title.slice(0, 40)}".`, { action: { label: 'Undo', run: () => call('undo') } });
}
async function addCollection() {
  const id = await attempt(() => call<string>('addCollection', props.ws.id, 'New collection'));
  if (id) editingColl.value = id;
}
async function deleteCollection(c: Collection) {
  await attempt(() => call('deleteCollection', props.ws.id, c.id));
  toast(`Deleted "${c.name}".`, { action: { label: 'Undo', run: () => call('undo') } });
}

// ---- drop: into a collection (optionally before a link) ----
const overColl = ref<string | null>(null);
const overLink = ref<string | null>(null);
function dragOver(e: DragEvent, collId: string, beforeId: string | null = null) {
  if (!acceptsLinks(e)) return;
  e.preventDefault();
  e.dataTransfer!.dropEffect = dragging.value?.kind === 'link' ? 'move' : 'copy';
  overColl.value = collId;
  overLink.value = beforeId;
}
async function drop(e: DragEvent, collId: string, beforeId: string | null = null) {
  e.preventDefault();
  e.stopPropagation();
  overColl.value = overLink.value = null;
  const d = readDrop(e);
  endDrag();
  if (!d || d.kind === 'workspace') return;
  if (d.kind === 'link' && d.wsId) {
    await attempt(() => call('moveLink', { wsId: d.wsId, collId: d.collId, linkId: d.linkId }, { wsId: props.ws.id, collId, beforeId }));
  } else {
    await attempt(() => call('saveLink', props.ws.id, collId, { url: d.url, title: d.title, icon: d.icon }, beforeId));
  }
}
const clearOver = (e: DragEvent) => {
  if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) overColl.value = overLink.value = null;
};
</script>

<template>
  <article class="ws" :style="{ '--c': COLORS[ws.color % COLORS.length] }">
    <header class="head">
      <div class="head-top">
        <button v-if="narrow" class="icon-btn back" aria-label="All workspaces" @click="emit('back')"><ArrowLeft /></button>
        <p class="mono crumbs">
          <span class="tag-dot" :class="{ pulse: here }" />
          <span>{{ folder ? folder.name.toLowerCase() : 'workspace' }}</span>
          <span class="slash">/</span>
          <span class="here-text" :class="{ live: here, other: otherWindow !== null }">{{ status.toLowerCase() }}</span>
        </p>
        <div class="actions">
          <button v-if="!here && otherWindow === null" class="btn" title="Open in a new window" @click="attempt(() => call('openInNewWindow', ws.id))">
            <ExternalLink /><span v-if="!narrow">New window</span>
          </button>
          <button v-if="otherWindow !== null" class="btn primary" @click="switchHere"><AppWindow /> Go to window</button>
          <button v-else-if="!here" class="btn primary" @click="switchHere">Switch here <ArrowRightLeft /></button>
          <button ref="menuBtn" class="icon-btn more" popovertarget="ws-menu" aria-label="More actions"><Ellipsis /></button>
          <div id="ws-menu" ref="menu" popover class="menu glass pop" @toggle="placeMenu">
            <button @click="editingTitle = true; menu?.hidePopover()"><Pencil /> Rename</button>
            <div class="swatches" role="radiogroup" aria-label="Colour">
              <button v-for="(c, i) in COLORS" :key="c" role="radio" :aria-checked="ws.color % COLORS.length === i" :aria-label="`Colour ${i + 1}`" :style="{ '--sw': c }" @click="setColor(i)">
                <Check v-if="ws.color % COLORS.length === i" />
              </button>
            </div>
            <button v-if="here" @click="call('unbind', store.windowId); menu?.hidePopover()"><Unlink /> Stop syncing this window</button>
            <template v-if="store.state.folders.length">
              <div class="menu-sep" />
              <span class="menu-label mono">move to</span>
              <button :disabled="!ws.folderId" @click="moveTo(null)">No folder</button>
              <button v-for="f in store.state.folders" :key="f.id" :disabled="ws.folderId === f.id" @click="moveTo(f.id)">{{ f.name }}</button>
            </template>
            <div class="menu-sep" />
            <button class="danger" @click="remove"><Trash2 /> Delete workspace</button>
          </div>
        </div>
      </div>
      <h1 class="display title-wrap">
        <InlineEdit v-if="editingTitle || store.renaming === ws.id" :value="ws.name" editing label="Workspace name"
          @save="(v) => call('updateWorkspace', ws.id, { name: v })" @done="editingTitle = false; store.renaming = null" />
        <button v-else class="title" title="Rename" @click="editingTitle = true">{{ ws.name }}</button>
      </h1>
      <dl class="facts mono">
        <div><dt>tabs</dt><dd>{{ pad(tabCount) }}</dd></div>
        <div><dt>saved</dt><dd>{{ pad(linkCount) }}</dd></div>
        <div><dt>collections</dt><dd>{{ pad(ws.collections.length) }}</dd></div>
      </dl>
    </header>

    <div class="content">
      <!-- Tabs -->
      <section class="section">
        <header class="section-head mono">
          <span>{{ here ? 'open tabs' : 'tabs' }}</span>
          <span class="num">{{ pad(tabCount) }}</span>
          <span class="hint">{{ here ? 'synced live' : 'open when you switch' }}</span>
        </header>
        <TransitionGroup v-if="here" tag="ul" name="row" class="list stagger">
          <LinkRow
            v-for="(t, i) in store.liveTabs" :key="t.id" :style="{ '--i': i }"
            :url="t.url!" :title="t.title || t.url!" :icon="t.favIconUrl" :active="t.active"
            draggable="true"
            @dragstart="startDrag($event, { kind: 'tab', tabId: t.id!, url: t.url!, title: t.title || t.url!, icon: t.favIconUrl })"
            @dragend="endDrag"
            @open="activate(t)"
          >
            <button class="icon-btn" aria-label="Save to collection" title="Save to collection" @click="saveTab(t)"><Bookmark /></button>
            <button class="icon-btn danger" aria-label="Close tab" title="Close tab" @click="closeTab(t)"><X /></button>
          </LinkRow>
        </TransitionGroup>
        <TransitionGroup v-else tag="ul" name="row" class="list stagger">
          <LinkRow
            v-for="(l, i) in ws.tabs" :key="l.id" :style="{ '--i': i }"
            :url="l.url" :title="l.title" :icon="l.icon" muted
            draggable="true"
            @dragstart="startDrag($event, { kind: 'link', wsId: ws.id, collId: null, linkId: l.id, url: l.url, title: l.title, icon: l.icon })"
            @dragend="endDrag"
            @open="(e) => openLink(l, e)"
          >
            <button class="icon-btn danger" aria-label="Remove from workspace" title="Remove" @click="removeLink(null, l)"><X /></button>
          </LinkRow>
        </TransitionGroup>
        <div v-if="!tabCount" class="empty">
          <p>{{ here ? 'No tabs in this window yet.' : 'No saved tabs.' }}</p>
          <span class="mono">{{ here ? 'anything you open here joins this workspace' : 'switch here and open what you need; it saves as you go' }}</span>
        </div>
      </section>

      <!-- Collections -->
      <section class="section">
        <header class="section-head mono">
          <span>collections</span>
          <span class="num">{{ pad(linkCount) }}</span>
          <button class="btn add" @click="addCollection"><Plus /> New collection</button>
        </header>
        <TransitionGroup tag="div" name="row" class="colls stagger">
          <div
            v-for="(c, i) in ws.collections" :key="c.id" :style="{ '--i': i + 2 }"
            class="coll" :class="{ over: overColl === c.id && !overLink }"
            @dragover="dragOver($event, c.id)" @dragleave="clearOver" @drop="drop($event, c.id)"
          >
            <div class="coll-bar mono">
              <InlineEdit v-if="editingColl === c.id" class="coll-edit" :value="c.name" editing label="Collection name"
                @save="(v) => call('updateCollection', ws.id, c.id, { name: v })" @done="editingColl = null" />
              <button v-else class="fold" :aria-expanded="!c.collapsed" @click="call('updateCollection', ws.id, c.id, { collapsed: !c.collapsed })">
                <span class="bar-dot" /><span class="coll-name">{{ c.name.toLowerCase() }}</span><span class="num">{{ pad(c.links.length) }}</span>
                <ChevronRight class="chev" />
              </button>
              <div class="coll-actions">
                <button v-if="c.links.length" class="icon-btn" aria-label="Open all" title="Open all" @click="call('openCollection', ws.id, c.id, store.windowId)"><ExternalLink /></button>
                <button class="icon-btn" aria-label="Rename collection" title="Rename" @click="editingColl = c.id"><Pencil /></button>
                <button class="icon-btn danger" aria-label="Delete collection" title="Delete" @click="deleteCollection(c)"><Trash2 /></button>
              </div>
            </div>
            <div class="collapse" :class="{ closed: c.collapsed }">
              <div>
                <TransitionGroup tag="ul" name="row" class="list inner">
                  <LinkRow
                    v-for="l in c.links" :key="l.id"
                    :url="l.url" :title="l.title" :icon="l.icon"
                    :drop-before="overColl === c.id && overLink === l.id"
                    draggable="true"
                    @dragstart="startDrag($event, { kind: 'link', wsId: ws.id, collId: c.id, linkId: l.id, url: l.url, title: l.title, icon: l.icon })"
                    @dragend="endDrag"
                    @dragover.stop="dragOver($event, c.id, l.id)"
                    @drop.stop="drop($event, c.id, l.id)"
                    @open="(e) => openLink(l, e)"
                  >
                    <button class="icon-btn danger" aria-label="Remove link" title="Remove" @click="removeLink(c.id, l)"><X /></button>
                  </LinkRow>
                </TransitionGroup>
                <p v-if="!c.links.length" class="drop-hint mono">drop tabs or links here</p>
              </div>
            </div>
          </div>
        </TransitionGroup>
        <div v-if="!ws.collections.length" class="empty">
          <p>No collections</p>
          <span class="mono">keep the docs, dashboards and repos this project keeps coming back to</span>
        </div>
      </section>
    </div>
  </article>
</template>

<style scoped>
.ws { display: flex; flex-direction: column; height: 100%; min-height: 0; container-type: inline-size; }

.head { padding: 18px 28px 22px; }
.head-top { display: flex; align-items: center; gap: 10px; min-height: 38px; }
.crumbs { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; margin: 0; color: var(--fg-2); white-space: nowrap; overflow: hidden; }
.crumbs .slash { color: var(--accent); }
.here-text.live { color: var(--fg); }
.here-text.other { color: var(--accent); }
.actions { display: flex; align-items: center; gap: 8px; }
.more { border: 1px solid rgb(255 255 255 / 0.14); width: 38px; height: 38px; }

.title-wrap { margin: 18px 0 0; font-size: clamp(34px, 6.2cqi, 84px); display: flex; min-width: 0; }
.title {
  min-width: 0; max-width: 100%; text-align: left;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  font: inherit; letter-spacing: inherit; text-transform: inherit; line-height: 1;
  padding-bottom: 0.06em;
  animation: reveal 800ms var(--ease) both;
  transition: color var(--fast);
}
.title:hover { color: var(--accent); }
.title-wrap :deep(.inline-edit) { font: inherit; text-transform: none; padding: 4px 14px; margin: 0 -14px; border-radius: 16px; }

.facts { display: flex; gap: 28px; margin: 16px 0 0; animation: reveal 800ms var(--ease) 100ms both; }
.facts div { display: flex; gap: 10px; }
.facts dt { color: var(--fg-2); }
.facts dd { margin: 0; color: var(--accent); }

.menu {
  position: fixed; inset: auto; margin: 0;
  min-width: 232px; padding: 6px;
  color: var(--fg);
  border-radius: 20px;
  transform-origin: top right;
  background: linear-gradient(135deg, rgb(255 255 255 / 0.08), transparent 60%), rgb(21 21 24 / 0.96);
}
.menu > button {
  display: flex; align-items: center; gap: 10px; width: 100%;
  height: 36px; padding: 0 12px; border-radius: 999px;
  text-align: left; font-size: 13.5px; font-weight: 500;
  transition: background var(--fast), color var(--fast);
}
.menu > button:hover:not(:disabled) { background: rgb(255 255 255 / 0.1); }
.menu > button.danger { color: var(--danger); }
.menu svg { width: 15px; height: 15px; color: var(--fg-2); }
.menu .danger svg { color: currentColor; }
.menu-sep { height: 1px; background: rgb(255 255 255 / 0.1); margin: 6px 8px; }
.menu-label { display: block; padding: 6px 12px 4px; color: var(--fg-2); }
.swatches { display: flex; gap: 8px; padding: 10px 12px; }
.swatches button {
  width: 18px; height: 18px; border-radius: 50%; background: var(--sw);
  display: grid; place-items: center;
  transition: transform var(--fast) var(--ease), box-shadow var(--fast);
}
.swatches button:hover { transform: scale(1.15); }
.swatches button[aria-checked='true'] { box-shadow: 0 0 0 2px var(--ink-2), 0 0 0 3.5px var(--sw); }
.swatches svg { width: 11px; height: 11px; color: var(--ink); stroke-width: 3; }

.content {
  flex: 1; min-height: 0; overflow-y: auto;
  display: grid; grid-template-columns: 1fr; gap: 36px;
  padding: 6px 28px 110px;
  align-content: start;
  mask-image: linear-gradient(to bottom, transparent, #000 14px);
}
@container (min-width: 960px) {
  .content { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 40px; }
}
.section { min-width: 0; }
.section-head {
  display: flex; align-items: center; gap: 10px;
  height: 38px; padding: 0 14px; margin-bottom: 8px;
  color: var(--fg); border-bottom: 1px solid rgb(255 255 255 / 0.08);
}
.section-head .hint { margin-left: auto; color: var(--fg-2); }
.section-head .add { margin-left: auto; height: 32px; padding: 0 14px; font-size: 12.5px; margin-right: -14px; }
.list { position: relative; list-style: none; margin: 0; padding: 0; }

.empty { margin: 8px 0; padding: 28px 24px; border: 1px dashed rgb(255 255 255 / 0.14); border-radius: 20px; }
.empty p { margin: 0 0 6px; font-weight: 600; font-size: 15px; }
.empty span { color: var(--fg-2); }

/* Collections as the portfolio's project frames */
.colls { position: relative; display: grid; gap: 14px; }
.coll {
  border: 1px solid var(--line); border-radius: var(--r-lg);
  background: color-mix(in oklab, var(--ink-2) 80%, transparent);
  overflow: clip;
  box-shadow: 0 40px 90px -60px color-mix(in oklab, var(--accent) 45%, transparent);
  transition: border-color var(--med), translate 600ms var(--ease), box-shadow var(--med);
}
.coll:hover { border-color: color-mix(in oklab, var(--accent) 45%, var(--line)); }
.coll.over { border-color: var(--accent); translate: 0 -4px; box-shadow: 0 30px 80px -40px var(--accent); }
.coll-bar { display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 6px 0 16px; border-bottom: 1px solid var(--line); color: var(--fg-2); }
.fold { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; height: 32px; text-align: left; color: var(--fg-2); font: inherit; transition: color var(--fast); }
.fold:hover { color: var(--fg); }
.bar-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); flex: none; }
.coll-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.coll-edit { flex: 1; }
.chev { width: 13px; height: 13px; flex: none; transform: rotate(90deg); transition: transform var(--med) var(--ease); }
.fold[aria-expanded='false'] .chev { transform: none; }
.coll-actions { display: flex; gap: 2px; opacity: 0; transition: opacity var(--fast); }
.coll-bar:hover .coll-actions, .coll-bar:focus-within .coll-actions { opacity: 1; }
.inner { padding: 6px; }
.drop-hint { margin: 10px; padding: 14px; border-radius: var(--r); border: 1px dashed rgb(255 255 255 / 0.12); color: var(--fg-2); text-align: center; }

@container (max-width: 560px) {
  .head { padding: 8px 8px 16px; }
  .title-wrap { font-size: clamp(28px, 11cqi, 44px); margin-top: 12px; }
  .facts { gap: 18px; }
  .actions .btn:not(.primary) { width: 38px; padding: 0; justify-content: center; }
  .content { padding: 4px 4px 96px; }
  .crumbs .here-text, .crumbs .slash { display: none; }
}
</style>
