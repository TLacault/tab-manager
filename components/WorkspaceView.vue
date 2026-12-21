<script setup lang="ts">
import { computed, ref } from 'vue';
import { browser } from 'wxt/browser';
import {
  AppWindow, ArrowLeft, ArrowRightLeft, Bookmark, ChevronRight, Ellipsis, ExternalLink, Plus, Trash2, X, Pencil, Unlink,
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
const cycleColor = () => call('updateWorkspace', props.ws.id, { color: (props.ws.color + 1) % COLORS.length });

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
  menu.value.style.top = `${r.bottom + 6}px`;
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
  <article class="ws" :style="{ '--tag': COLORS[ws.color % COLORS.length] }">
    <header class="head">
      <button v-if="narrow" class="icon-btn back" aria-label="All workspaces" @click="emit('back')"><ArrowLeft /></button>
      <div class="titles">
        <h1>
          <InlineEdit v-if="editingTitle || store.renaming === ws.id" :value="ws.name" editing label="Workspace name"
            @save="(v) => call('updateWorkspace', ws.id, { name: v })" @done="editingTitle = false; store.renaming = null" />
          <span v-else class="name-plate">
            <button class="title-btn" title="Rename" @click="editingTitle = true">{{ ws.name }}</button>
            <button class="swatch" :aria-label="`Colour of ${ws.name}. Click to change.`" title="Change colour" @click="cycleColor" />
          </span>
        </h1>
        <p class="meta">
          <span :class="{ live: here }">{{ status }}</span>
          <span class="num">{{ tabCount }} tabs · {{ linkCount }} saved</span>
        </p>
      </div>
      <div class="head-actions">
        <button v-if="!here && otherWindow === null" class="btn primary" @click="switchHere"><ArrowRightLeft /> Switch here</button>
        <button v-if="otherWindow !== null" class="btn primary" @click="switchHere"><AppWindow /> Go to window</button>
        <button v-if="!here && otherWindow === null" class="btn" title="Open in a new window" @click="attempt(() => call('openInNewWindow', ws.id))">
          <ExternalLink /><span v-if="!narrow">New window</span>
        </button>
        <button ref="menuBtn" class="icon-btn more" popovertarget="ws-menu" aria-label="More actions"><Ellipsis /></button>
        <div id="ws-menu" ref="menu" popover class="menu" @toggle="placeMenu">
          <button @click="editingTitle = true; menu?.hidePopover()"><Pencil /> Rename</button>
          <button v-if="here" @click="call('unbind', store.windowId); menu?.hidePopover()"><Unlink /> Stop syncing this window</button>
          <div v-if="store.state.folders.length" class="menu-group">
            <span class="menu-label">Move to</span>
            <button :disabled="!ws.folderId" @click="moveTo(null)">Top level</button>
            <button v-for="f in store.state.folders" :key="f.id" :disabled="ws.folderId === f.id" @click="moveTo(f.id)">{{ f.name }}</button>
          </div>
          <button class="danger" @click="remove"><Trash2 /> Delete workspace</button>
        </div>
      </div>
    </header>

    <div class="body">
      <!-- Tabs: live when this window holds the workspace, saved otherwise -->
      <section class="col">
        <h2 class="col-head">
          <span>{{ here ? 'Open now' : 'Tabs' }}</span>
          <span class="num">{{ tabCount }}</span>
          <span class="hint">{{ here ? 'synced live' : 'open when you switch' }}</span>
        </h2>
        <ul v-if="here" class="list">
          <LinkRow
            v-for="t in store.liveTabs" :key="t.id"
            :url="t.url!" :title="t.title || t.url!" :icon="t.favIconUrl" :active="t.active"
            draggable="true"
            @dragstart="startDrag($event, { kind: 'tab', tabId: t.id!, url: t.url!, title: t.title || t.url!, icon: t.favIconUrl })"
            @dragend="endDrag"
            @open="activate(t)"
          >
            <button class="icon-btn" aria-label="Save to collection" title="Save to collection" @click="saveTab(t)"><Bookmark /></button>
            <button class="icon-btn danger" aria-label="Close tab" title="Close tab" @click="closeTab(t)"><X /></button>
          </LinkRow>
        </ul>
        <ul v-else class="list">
          <LinkRow
            v-for="l in ws.tabs" :key="l.id"
            :url="l.url" :title="l.title" :icon="l.icon" muted
            draggable="true"
            @dragstart="startDrag($event, { kind: 'link', wsId: ws.id, collId: null, linkId: l.id, url: l.url, title: l.title, icon: l.icon })"
            @dragend="endDrag"
            @open="(e) => openLink(l, e)"
          >
            <button class="icon-btn danger" aria-label="Remove from workspace" title="Remove" @click="removeLink(null, l)"><X /></button>
          </LinkRow>
        </ul>
        <p v-if="!tabCount" class="empty">
          {{ here ? 'No tabs in this window yet. Anything you open here joins this workspace.' : 'No tabs saved. Switch here and open what you need: it is saved as you go.' }}
        </p>
      </section>

      <!-- Collections: saved links that stay when tabs close -->
      <section class="col">
        <h2 class="col-head">
          <span>Collections</span>
          <span class="num">{{ linkCount }}</span>
          <button class="btn ghost add" @click="addCollection"><Plus /> New</button>
        </h2>
        <div
          v-for="c in ws.collections" :key="c.id"
          class="coll" :class="{ over: overColl === c.id && !overLink }"
          @dragover="dragOver($event, c.id)" @dragleave="clearOver" @drop="drop($event, c.id)"
        >
          <div class="coll-head">
            <InlineEdit v-if="editingColl === c.id" :value="c.name" editing label="Collection name"
              @save="(v) => call('updateCollection', ws.id, c.id, { name: v })" @done="editingColl = null" />
            <button v-else class="fold" :aria-expanded="!c.collapsed" @click="call('updateCollection', ws.id, c.id, { collapsed: !c.collapsed })">
              <ChevronRight class="chev" /> <span class="coll-name">{{ c.name }}</span>
            </button>
            <span class="num">{{ c.links.length }}</span>
            <div class="coll-actions">
              <button v-if="c.links.length" class="icon-btn" aria-label="Open all in this window" title="Open all" @click="call('openCollection', ws.id, c.id, store.windowId)"><ExternalLink /></button>
              <button class="icon-btn" aria-label="Rename collection" title="Rename" @click="editingColl = c.id"><Pencil /></button>
              <button class="icon-btn danger" aria-label="Delete collection" title="Delete" @click="deleteCollection(c)"><Trash2 /></button>
            </div>
          </div>
          <ul v-if="!c.collapsed" class="list">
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
            <li v-if="!c.links.length" class="drop-hint">Drag tabs or links here, or press <Bookmark class="inline" /> on a tab.</li>
          </ul>
        </div>
        <p v-if="!ws.collections.length" class="empty">No collections. Make one for the docs, dashboards and repos this project keeps coming back to.</p>
      </section>
    </div>
  </article>
</template>

<style scoped>
.ws { display: flex; flex-direction: column; height: 100%; min-height: 0; container-type: inline-size; }
/* Switching is a hinge, not a float: two frames, 90ms each. */
.head, .body { animation: step-in 180ms var(--step) both; }
.body { animation-delay: 60ms; }
@keyframes step-in { from { transform: translateX(10px); opacity: 0; } }

.head {
  display: flex; align-items: center; gap: 14px;
  padding: 18px 24px 16px;
  border-bottom: 1px solid var(--rule);
}
.name-plate {
  display: inline-flex; align-items: center; gap: 10px; max-width: 100%;
  background: var(--tag); color: var(--plate-ink);
  padding: 3px 6px 3px 12px; border-radius: var(--r-sm);
}
.swatch { width: 16px; height: 16px; flex: none; border-radius: 3px; border: 1.5px solid color-mix(in oklab, var(--plate-ink) 55%, transparent); }
.swatch:hover { background: color-mix(in oklab, var(--plate-ink) 15%, transparent); }
.titles { flex: 1; min-width: 0; }
h1 { margin: 0; font-size: 20px; font-weight: 640; letter-spacing: -0.015em; line-height: 1.2; display: flex; }
.title-btn { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: left; font-weight: inherit; border-radius: var(--r-sm); }
.title-btn:hover { text-decoration: underline; text-decoration-color: color-mix(in oklab, var(--plate-ink) 40%, transparent); text-underline-offset: 4px; }
.title-btn:focus-visible { outline-color: var(--plate-ink); }
.meta { padding-left: 1px; }
.meta { margin: 3px 0 0; display: flex; gap: 10px; color: var(--text-3); font-size: 12.5px; white-space: nowrap; overflow: hidden; }
.meta .live { color: var(--ok); }
.meta .live::before { content: ''; display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: currentColor; margin: 0 6px 1px 0; }
.head-actions { display: flex; align-items: center; gap: 6px; }

.menu {
  position: fixed; inset: auto; margin: 0;
  min-width: 210px; padding: 5px;
  background: var(--cell-hi); color: var(--text);
  border: 1px solid var(--rule-hi); border-radius: var(--r);
  box-shadow: var(--shadow-lg);
}
.menu button {
  display: flex; align-items: center; gap: 9px; width: 100%;
  height: 30px; padding: 0 9px; border-radius: var(--r-sm);
  text-align: left; font-size: 12.5px;
}
.menu button:hover:not(:disabled) { background: var(--cell-press); }
.menu button.danger { color: var(--danger); }
.menu svg { width: 14px; height: 14px; }
.menu-group { border-block: 1px solid var(--rule); margin: 4px 0; padding: 4px 0; }
.menu-label { display: block; padding: 4px 9px 2px; font-size: 11px; color: var(--text-3); text-transform: uppercase; letter-spacing: 0.08em; }

.body {
  flex: 1; min-height: 0; overflow-y: auto;
  display: grid; grid-template-columns: 1fr; gap: 28px;
  padding: 18px 24px 40px;
  align-content: start;
}
@container (min-width: 820px) {
  .body { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 40px; }
}
.col { min-width: 0; }
.col-head {
  display: flex; align-items: center; gap: 8px;
  height: 36px; margin: 0 0 8px; padding: 0 8px;
  border-bottom: 1px solid var(--rule);
  font-size: 11.5px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text-2);
}
.col-head .hint { margin-left: auto; font-weight: 400; letter-spacing: 0; text-transform: none; color: var(--text-3); font-size: 12px; }
.col-head .add { margin-left: auto; height: 24px; padding: 0 8px; text-transform: none; letter-spacing: 0; font-size: 12px; }
.col-head .add svg { width: 13px; height: 13px; }
.list { list-style: none; margin: 0; padding: 0; }
.empty { color: var(--text-3); margin: 10px 8px; max-width: 46ch; }

.coll { border-radius: var(--r); padding: 2px 0 6px; transition: background 120ms; }
.coll + .coll { margin-top: 6px; }
.coll.over { background: color-mix(in oklab, var(--plate) 7%, transparent); outline: 1px dashed var(--plate); }
.coll-head { display: flex; align-items: center; gap: 6px; height: 30px; padding: 0 4px 0 8px; }
.coll-head .fold { display: flex; align-items: center; gap: 6px; min-width: 0; font-weight: 600; font-size: 13px; text-align: left; }
.coll-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chev { width: 13px; height: 13px; flex: none; color: var(--text-3); transition: transform 160ms var(--ease); }
.fold[aria-expanded='true'] .chev { transform: rotate(90deg); }
.coll-actions { margin-left: auto; display: flex; opacity: 0; transition: opacity 100ms; }
.coll-head:hover .coll-actions, .coll-head:focus-within .coll-actions { opacity: 1; }
.drop-hint { margin: 2px 8px 4px 27px; padding: 9px 12px; border: 1px dashed var(--rule-hi); border-radius: var(--r); color: var(--text-3); font-size: 12px; }
.inline { width: 12px; height: 12px; vertical-align: -2px; }

@container (max-width: 520px) {
  .head { padding: 12px 12px 12px 10px; gap: 10px; flex-wrap: wrap; }
  .head-actions:has(.btn) { width: 100%; }
  .head-actions:not(:has(.btn)) { margin-left: auto; }
  .head-actions .btn.primary { flex: 1; justify-content: center; }
  .head-actions .more { margin-left: auto; }
  h1 { font-size: 17px; }
  .body { padding: 12px 10px 32px; }
}
</style>
