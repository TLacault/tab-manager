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
const initial = computed(() => [...props.ws.name.trim()][0]?.toUpperCase() ?? '?');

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
    <header class="bar">
      <button v-if="narrow" class="icon-btn" aria-label="All workspaces" @click="emit('back')"><ArrowLeft /></button>
      <nav class="crumbs" aria-label="Location">
        <span v-if="folder && !narrow" class="crumb">{{ folder.name }}</span>
        <ChevronRight v-if="folder && !narrow" class="sep" />
        <span class="avatar">{{ initial }}</span>
        <InlineEdit v-if="editingTitle || store.renaming === ws.id" class="title-edit" :value="ws.name" editing label="Workspace name"
          @save="(v) => call('updateWorkspace', ws.id, { name: v })" @done="editingTitle = false; store.renaming = null" />
        <button v-else class="title" title="Rename" @click="editingTitle = true">{{ ws.name }}</button>
      </nav>
      <div class="bar-actions">
        <span class="status" :class="{ live: here, other: otherWindow !== null }">
          <span class="dot" /><span class="status-text">{{ status }}</span>
        </span>
        <button v-if="!here && otherWindow === null" class="btn ghost" title="Open in a new window" @click="attempt(() => call('openInNewWindow', ws.id))">
          <ExternalLink /><span v-if="!narrow">New window</span>
        </button>
        <button v-if="otherWindow !== null" class="btn primary" @click="switchHere"><AppWindow /> Go to window</button>
        <button v-else-if="!here" class="btn primary" @click="switchHere"><ArrowRightLeft /> Switch</button>
        <button ref="menuBtn" class="icon-btn" popovertarget="ws-menu" aria-label="More actions"><Ellipsis /></button>
        <div id="ws-menu" ref="menu" popover class="menu pop" @toggle="placeMenu">
          <button @click="editingTitle = true; menu?.hidePopover()"><Pencil /> Rename</button>
          <div class="swatches" role="radiogroup" aria-label="Colour">
            <button v-for="(c, i) in COLORS" :key="c" role="radio" :aria-checked="ws.color % COLORS.length === i" :aria-label="`Colour ${i + 1}`" :style="{ '--sw': c }" @click="setColor(i)">
              <Check v-if="ws.color % COLORS.length === i" />
            </button>
          </div>
          <button v-if="here" @click="call('unbind', store.windowId); menu?.hidePopover()"><Unlink /> Stop syncing this window</button>
          <template v-if="store.state.folders.length">
            <div class="menu-sep" />
            <span class="menu-label">Move to</span>
            <button :disabled="!ws.folderId" @click="moveTo(null)">No folder</button>
            <button v-for="f in store.state.folders" :key="f.id" :disabled="ws.folderId === f.id" @click="moveTo(f.id)">{{ f.name }}</button>
          </template>
          <div class="menu-sep" />
          <button class="danger" @click="remove"><Trash2 /> Delete workspace</button>
        </div>
      </div>
    </header>

    <div class="content">
      <!-- Tabs -->
      <section class="section">
        <header class="section-head">
          <h2>{{ here ? 'Open tabs' : 'Tabs' }}</h2>
          <span class="num">{{ tabCount }}</span>
          <span class="hint">{{ here ? 'Synced live' : 'Open when you switch' }}</span>
        </header>
        <TransitionGroup v-if="here" tag="ul" name="row" class="list">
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
        </TransitionGroup>
        <TransitionGroup v-else tag="ul" name="row" class="list">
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
        </TransitionGroup>
        <div v-if="!tabCount" class="empty">
          <p>{{ here ? 'No tabs in this window yet.' : 'No saved tabs.' }}</p>
          <span>{{ here ? 'Anything you open here joins this workspace.' : 'Switch to this workspace and open what you need; it saves as you go.' }}</span>
        </div>
      </section>

      <!-- Collections -->
      <section class="section">
        <header class="section-head">
          <h2>Collections</h2>
          <span class="num">{{ linkCount }}</span>
          <button class="btn ghost add" @click="addCollection"><Plus /> New collection</button>
        </header>
        <TransitionGroup tag="div" name="row" class="colls">
          <div
            v-for="c in ws.collections" :key="c.id"
            class="coll" :class="{ over: overColl === c.id && !overLink }"
            @dragover="dragOver($event, c.id)" @dragleave="clearOver" @drop="drop($event, c.id)"
          >
            <div class="coll-head">
              <InlineEdit v-if="editingColl === c.id" class="coll-edit" :value="c.name" editing label="Collection name"
                @save="(v) => call('updateCollection', ws.id, c.id, { name: v })" @done="editingColl = null" />
              <button v-else class="fold" :aria-expanded="!c.collapsed" @click="call('updateCollection', ws.id, c.id, { collapsed: !c.collapsed })">
                <ChevronRight class="chev" /><span class="coll-name">{{ c.name }}</span><span class="num">{{ c.links.length }}</span>
              </button>
              <div class="coll-actions">
                <button v-if="c.links.length" class="icon-btn" aria-label="Open all" title="Open all" @click="call('openCollection', ws.id, c.id, store.windowId)"><ExternalLink /></button>
                <button class="icon-btn" aria-label="Rename collection" title="Rename" @click="editingColl = c.id"><Pencil /></button>
                <button class="icon-btn danger" aria-label="Delete collection" title="Delete" @click="deleteCollection(c)"><Trash2 /></button>
              </div>
            </div>
            <div class="collapse" :class="{ closed: c.collapsed }">
              <div>
                <TransitionGroup tag="ul" name="row" class="list">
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
                <p v-if="!c.links.length" class="drop-hint">Drop tabs or links here</p>
              </div>
            </div>
          </div>
        </TransitionGroup>
        <div v-if="!ws.collections.length" class="empty">
          <p>No collections</p>
          <span>Keep the docs, dashboards and repos this project keeps coming back to.</span>
        </div>
      </section>
    </div>
  </article>
</template>

<style scoped>
.ws { display: flex; flex-direction: column; height: 100%; min-height: 0; container-type: inline-size; }

.bar {
  display: flex; align-items: center; gap: 8px;
  height: 48px; flex: none; padding: 0 12px 0 20px;
  border-bottom: 1px solid var(--border);
}
.crumbs { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; }
.crumb { color: var(--text-3); font-weight: 500; white-space: nowrap; }
.sep { width: 13px; height: 13px; color: var(--text-3); flex: none; margin: 0 -2px; }
.avatar { width: 20px; height: 20px; font-size: 11px; }
.title {
  min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  font-weight: 600; font-size: 14px; letter-spacing: -0.01em; text-align: left;
  padding: 2px 6px; margin-left: -6px; border-radius: var(--r);
  transition: background var(--fast);
}
.title:hover { background: var(--hover); }
.title-edit { font-weight: 600; font-size: 14px; max-width: 360px; }
.bar-actions { display: flex; align-items: center; gap: 6px; }

.status {
  display: inline-flex; align-items: center; gap: 6px;
  height: 22px; padding: 0 8px; margin-right: 4px;
  border: 1px solid var(--border); border-radius: 999px;
  font-size: 11.5px; font-weight: 500; color: var(--text-3); white-space: nowrap;
}
.status .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--text-3); opacity: 0.6; }
.status.live { color: var(--green); border-color: color-mix(in oklab, var(--green) 30%, transparent); }
.status.live .dot { background: var(--green); opacity: 1; animation: pulse 2.4s var(--ease-in-out) infinite; }
.status.other .dot { background: var(--accent); opacity: 1; }
@keyframes pulse { 50% { box-shadow: 0 0 0 4px color-mix(in oklab, var(--green) 18%, transparent); } }

.menu {
  position: fixed; inset: auto; margin: 0;
  min-width: 220px; padding: 4px;
  background: var(--surface); color: var(--text);
  border: 0; border-radius: var(--r-lg);
  box-shadow: var(--shadow-pop);
  opacity: 0; transform: translateY(-4px) scale(0.98); transform-origin: top right;
}
.menu > button {
  display: flex; align-items: center; gap: 9px; width: 100%;
  height: 30px; padding: 0 8px; border-radius: var(--r);
  text-align: left; font-size: 12.5px; color: var(--text);
  transition: background var(--fast);
}
.menu > button:hover:not(:disabled) { background: var(--active); }
.menu > button.danger { color: var(--danger); }
.menu svg { width: 14px; height: 14px; color: var(--text-3); }
.menu .danger svg { color: currentColor; }
.menu-sep { height: 1px; background: var(--border); margin: 4px -4px; }
.menu-label { display: block; padding: 6px 8px 2px; font-size: 11.5px; color: var(--text-3); }
.swatches { display: flex; gap: 6px; padding: 8px; }
.swatches button {
  width: 18px; height: 18px; border-radius: 50%; background: var(--sw);
  display: grid; place-items: center; color: #fff;
  transition: transform var(--fast) var(--ease), box-shadow var(--fast);
}
.swatches button:hover { transform: scale(1.12); }
.swatches button[aria-checked='true'] { box-shadow: 0 0 0 2px var(--surface), 0 0 0 3.5px var(--sw); }
.swatches svg { width: 11px; height: 11px; color: #fff; stroke-width: 3; }

.content {
  flex: 1; min-height: 0; overflow-y: auto;
  display: grid; grid-template-columns: 1fr; gap: 28px;
  padding: 16px 20px 48px;
  align-content: start;
}
@container (min-width: 900px) {
  .content { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 32px; }
}
.section { min-width: 0; }
.section-head {
  display: flex; align-items: center; gap: 8px;
  height: 32px; padding: 0 10px; margin-bottom: 4px;
}
.section-head h2 { margin: 0; font-size: 12.5px; font-weight: 600; color: var(--text); }
.section-head .hint { margin-left: auto; font-size: 12px; color: var(--text-3); }
.section-head .add { margin-left: auto; height: 26px; padding: 0 8px; font-size: 12px; margin-right: -8px; }
.list { position: relative; list-style: none; margin: 0; padding: 0; }

.empty {
  margin: 4px 0; padding: 20px;
  border: 1px dashed var(--border-2); border-radius: var(--r-lg);
  text-align: center;
}
.empty p { margin: 0 0 2px; font-weight: 500; color: var(--text-2); }
.empty span { color: var(--text-3); font-size: 12px; }

.colls { position: relative; display: grid; gap: 6px; }
.coll {
  border: 1px solid var(--border); border-radius: var(--r-lg);
  padding: 4px; background: color-mix(in oklab, var(--panel) 60%, transparent);
  transition: border-color var(--fast), background var(--fast), box-shadow var(--fast);
}
.coll.over { border-color: var(--accent); background: var(--accent-soft); box-shadow: 0 0 0 3px var(--accent-soft); }
.coll-head { display: flex; align-items: center; gap: 6px; height: 30px; padding: 0 2px 0 6px; }
.fold { flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px; height: 26px; font-weight: 600; font-size: 12.5px; text-align: left; }
.coll-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.coll-edit { flex: 1; font-weight: 600; font-size: 12.5px; }
.chev { width: 13px; height: 13px; flex: none; color: var(--text-3); transform: rotate(90deg); transition: transform var(--med) var(--ease); }
.fold[aria-expanded='false'] .chev { transform: none; }
.coll-actions { display: flex; gap: 2px; opacity: 0; transition: opacity var(--fast); }
.coll-head:hover .coll-actions, .coll-head:focus-within .coll-actions { opacity: 1; }
.drop-hint { margin: 2px 4px 4px; padding: 10px; border-radius: var(--r); background: var(--hover); color: var(--text-3); font-size: 12px; text-align: center; }

@container (max-width: 520px) {
  .bar { padding: 0 8px; gap: 4px; }
  .status { border: 0; padding: 0 4px; }
  .status-text { display: none; }
  .content { padding: 10px 8px 32px; }
  .section-head { padding: 0 8px; }
}
</style>
