<script setup lang="ts">
import { computed, ref } from 'vue';
import { AppWindow, ArrowRightLeft, Maximize2, ChevronRight, FolderPlus, Plus, Search, Settings, Trash2, Pencil } from '@lucide/vue';
import Favicon from './Favicon.vue';
import InlineEdit from './InlineEdit.vue';
import { boundId, store, windowOf } from '@/composables/store';
import { attempt, toast } from '@/composables/toast';
import { dragging, endDrag, readDrop, startDrag, acceptsLinks } from '@/composables/dnd';
import { call } from '@/utils/rpc';
import { COLORS, type Workspace } from '@/utils/types';

defineProps<{ expandable?: boolean }>();
const emit = defineEmits<{ select: [id: string]; expand: [] }>();
const mac = navigator.platform.toLowerCase().includes('mac');

const groups = computed(() => {
  const s = store.state;
  return [
    { folder: null, items: s.workspaces.filter((w) => !w.folderId || !s.folders.some((f) => f.id === w.folderId)) },
    ...s.folders.map((f) => ({ folder: f, items: s.workspaces.filter((w) => w.folderId === f.id) })),
  ];
});

const slips = (w: Workspace) => w.tabs.slice(0, 3);
const count = (w: Workspace) => (w.id === boundId.value ? store.liveTabs.length : w.tabs.length);

async function switchTo(id: string) {
  const r = await attempt(() => call<{ rescued?: string; focused?: boolean }>('switchTo', store.windowId, id));
  if (r?.rescued) toast(`Your unsaved tabs were kept as "${r.rescued}".`);
}

async function newWorkspace(folderId: string | null = null) {
  const id = await attempt(() => call<string>('createWorkspace', 'New workspace', folderId));
  if (!id) return;
  emit('select', id);
  store.renaming = id;
}
async function newFolder() {
  const id = await attempt(() => call<string>('createFolder', 'New folder'));
  if (id) store.renaming = id;
}
async function deleteFolder(id: string, name: string) {
  await attempt(() => call('deleteFolder', id));
  toast(`Folder "${name}" removed. Its workspaces moved to the top.`, { action: { label: 'Undo', run: () => call('undo') } });
}

// ---- keyboard: arrows walk the rack ----
function onKey(e: KeyboardEvent) {
  const cells = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[data-cell]')];
  const i = cells.indexOf(document.activeElement as HTMLElement);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    cells[Math.max(0, Math.min(cells.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus();
  }
}
function onCellKey(e: KeyboardEvent, w: Workspace) {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); switchTo(w.id); }
  if (e.key === 'F2') { e.preventDefault(); store.renaming = w.id; }
}

// ---- drag and drop ----
const over = ref<string | null>(null); // `ws:id` or `folder:id|root`
function dragOverCell(e: DragEvent, w: Workspace) {
  const d = dragging.value;
  if (d?.kind === 'workspace' ? d.wsId === w.id : !acceptsLinks(e)) return;
  e.preventDefault();
  e.dataTransfer!.dropEffect = 'move';
  over.value = `ws:${w.id}`;
}
async function dropOnCell(e: DragEvent, w: Workspace) {
  e.preventDefault();
  over.value = null;
  const d = readDrop(e);
  endDrag();
  if (!d) return;
  if (d.kind === 'workspace') return attempt(() => call('moveWorkspace', d.wsId, w.folderId, w.id));
  if (d.kind === 'tab') {
    if (w.id === boundId.value) return;
    await attempt(() => call('sendTab', d.tabId, w.id));
    return toast(`Moved to ${w.name}.`);
  }
  if (d.wsId) await attempt(() => call('moveLink', { wsId: d.wsId, collId: d.collId, linkId: d.linkId }, { wsId: w.id, collId: w.collections[0]?.id ?? null }));
  else await attempt(() => call('saveLink', w.id, null, { url: d.url, title: d.title }));
  toast(`Saved to ${w.name}.`);
}
function dragOverFolder(e: DragEvent, key: string) {
  if (dragging.value?.kind !== 'workspace') return;
  e.preventDefault();
  over.value = key;
}
function dropOnFolder(e: DragEvent, folderId: string | null) {
  e.preventDefault();
  over.value = null;
  const d = dragging.value;
  endDrag();
  if (d?.kind === 'workspace') attempt(() => call('moveWorkspace', d.wsId, folderId, null));
}
</script>

<template>
  <nav class="rack" aria-label="Workspaces">
    <header class="top">
      <div class="mark" aria-label="YATM">
        <span class="plate">Y</span><span class="word">YATM</span>
      </div>
      <div class="top-actions">
        <button v-if="expandable" class="icon-btn" aria-label="Open full view" title="Open full view" @click="emit('expand')"><Maximize2 /></button>
        <button class="icon-btn" aria-label="Settings" title="Settings" @click="store.settingsOpen = true"><Settings /></button>
      </div>
    </header>

    <button class="search" @click="store.paletteOpen = true">
      <Search />
      <span>Find tabs, links, workspaces</span>
      <kbd>{{ mac ? '⌘' : 'Ctrl' }} K</kbd>
    </button>

    <div class="shelves" @keydown="onKey">
      <section
        v-for="g in groups"
        :key="g.folder?.id ?? 'root'"
        class="shelf"
        :class="{ over: over === `folder:${g.folder?.id ?? 'root'}` }"
        @dragover="dragOverFolder($event, `folder:${g.folder?.id ?? 'root'}`)"
        @dragleave.self="over = null"
        @drop="dropOnFolder($event, g.folder?.id ?? null)"
      >
        <div v-if="g.folder" class="shelf-label">
          <div v-if="store.renaming === g.folder.id" class="fold">
            <ChevronRight class="chev" />
            <InlineEdit
              :value="g.folder.name"
              editing
              label="Folder name"
              @save="(v) => call('updateFolder', g.folder!.id, { name: v })"
              @done="store.renaming = null"
            />
          </div>
          <button
            v-else
            class="fold"
            :aria-expanded="!g.folder.collapsed"
            @click="call('updateFolder', g.folder.id, { collapsed: !g.folder.collapsed })"
          >
            <ChevronRight class="chev" />
            <span class="fold-name">{{ g.folder.name }}</span>
          </button>
          <div class="shelf-actions">
            <button class="icon-btn" aria-label="New workspace in this folder" @click="newWorkspace(g.folder.id)"><Plus /></button>
            <button class="icon-btn" aria-label="Rename folder" @click="store.renaming = g.folder.id"><Pencil /></button>
            <button class="icon-btn danger" aria-label="Delete folder" @click="deleteFolder(g.folder.id, g.folder.name)"><Trash2 /></button>
          </div>
          <span class="num folder-count">{{ g.items.length }}</span>
        </div>

        <ul v-if="!g.folder?.collapsed" class="cells">
          <li
            v-for="w in g.items"
            :key="w.id"
            class="cell"
            :class="{
              'cell-empty': !count(w) && !w.collections.some((c) => c.links.length),
              selected: store.selectedId === w.id,
              here: boundId === w.id,
              over: over === `ws:${w.id}`,
              lifting: dragging?.kind === 'workspace' && dragging.wsId === w.id,
            }"
            :style="{ '--tag': COLORS[w.color % COLORS.length] }"
            draggable="true"
            @dragstart="startDrag($event, { kind: 'workspace', wsId: w.id })"
            @dragend="endDrag(); over = null"
            @dragover="dragOverCell($event, w)"
            @dragleave="over = null"
            @drop.stop="dropOnCell($event, w)"
          >
            <div v-if="store.renaming === w.id" class="cell-main">
              <span class="tag" />
              <InlineEdit
                class="name"
                :value="w.name"
                editing
                label="Workspace name"
                @save="(v) => call('updateWorkspace', w.id, { name: v })"
                @done="store.renaming = null"
              />
            </div>
            <button
              v-else
              data-cell
              class="cell-main"
              :aria-current="store.selectedId === w.id ? 'true' : undefined"
              @click="emit('select', w.id)"
              @dblclick="switchTo(w.id)"
              @keydown="onCellKey($event, w)"
            >
              <span class="tag" />
              <span class="name">{{ w.name }}</span>
              <span class="slips" aria-hidden="true">
                <Favicon v-for="(t, i) in slips(w)" :key="t.id" :url="t.url" :icon="t.icon" :size="14" :style="{ zIndex: 3 - i }" />
                <AppWindow v-if="windowOf(w.id) !== null && boundId !== w.id" class="elsewhere" aria-label="Open in another window" />
              </span>
              <span class="num count">{{ count(w) }}</span>
            </button>
            <button
              v-if="boundId !== w.id"
              class="icon-btn swap"
              :aria-label="`Switch this window to ${w.name}`"
              title="Switch this window (double-click)"
              @click="switchTo(w.id)"
            >
              <ArrowRightLeft />
            </button>
          </li>
          <li v-if="!g.items.length && g.folder" class="empty-shelf">Drag workspaces here</li>
        </ul>
      </section>
    </div>

    <footer class="bottom">
      <button class="btn ghost" @click="newWorkspace()"><Plus /> Workspace</button>
      <button class="btn ghost" @click="newFolder"><FolderPlus /> Folder</button>
    </footer>
  </nav>
</template>

<style scoped>
.rack {
  display: flex; flex-direction: column;
  height: 100%; min-height: 0;
  background: var(--rack);
  border-right: 1px solid var(--rule);
}
.top { display: flex; align-items: center; justify-content: space-between; padding: 14px 12px 10px 16px; }
.top-actions { display: flex; gap: 2px; }
.mark { display: flex; align-items: center; gap: 9px; font-weight: 700; letter-spacing: 0.06em; font-size: 12.5px; }
.mark .plate {
  width: 22px; height: 22px; display: grid; place-items: center;
  background: var(--plate); color: var(--plate-ink);
  border-radius: 4px; font: 800 13px/1 var(--mono);
}

.search {
  margin: 0 10px 12px;
  height: 34px; padding: 0 8px 0 10px;
  display: flex; align-items: center; gap: 9px;
  border: 1px solid var(--rule-hi);
  border-radius: var(--r);
  background: var(--ground);
  color: var(--text-3);
  font-size: 12.5px;
  transition: border-color 120ms;
}
.search:hover { border-color: var(--text-3); color: var(--text-2); }
.search svg { width: 15px; height: 15px; }
.search span { flex: 1; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.shelves { flex: 1; overflow-y: auto; padding: 0 8px 12px; }
.shelf { padding-top: 4px; border-radius: var(--r); }
.shelf + .shelf { margin-top: 10px; }
.shelf.over { background: color-mix(in oklab, var(--plate) 8%, transparent); outline: 1px dashed var(--plate); }

.shelf-label {
  display: flex; align-items: center; gap: 4px;
  height: 28px; padding: 0 10px 0 0;
  margin-bottom: 6px;
}
.fold {
  flex: 0 1 auto; min-width: 0; margin-right: auto;
  display: flex; align-items: center; gap: 6px;
  height: 20px; padding: 0 8px 0 4px;
  border: 1px solid var(--rule-hi); border-radius: var(--r-sm);
  background: var(--cell);
  text-transform: uppercase; letter-spacing: 0.08em;
  font-size: 11px; font-weight: 600; color: var(--text-2);
  text-align: left;
}
.chev { width: 13px; height: 13px; flex: none; transition: transform 160ms var(--ease); }
.fold[aria-expanded='true'] .chev { transform: rotate(90deg); }
.shelf-actions { display: flex; opacity: 0; transition: opacity 100ms; }
.shelf-label:hover .shelf-actions, .shelf-label:focus-within .shelf-actions { opacity: 1; }
.shelf-actions .icon-btn { width: 22px; height: 22px; }
.folder-count { width: 3ch; text-align: right; margin-left: 4px; }
.shelf-actions svg { width: 13px; height: 13px; }

.cells {
  list-style: none; margin: 0; padding: 0;
  border: 1px solid var(--rule); border-radius: var(--r);
  background: var(--ground);
  overflow: hidden;
}
.cell { position: relative; display: flex; align-items: center; }
.cell + .cell { border-top: 1px solid var(--rule); }
.cell-main {
  flex: 1; min-width: 0;
  display: grid;
  grid-template-columns: 8px minmax(0, 1fr) auto 3ch;
  align-items: center; column-gap: 10px;
  height: 38px; padding: 0 10px;
  text-align: left;
  transition: background 100ms;
}
.cell:hover .cell-main { background: var(--cell); }
.cell.selected .cell-main { background: var(--cell-hi); box-shadow: inset 2px 0 0 var(--text-3); }
.cell-main::after { content: ''; position: absolute; top: 0; bottom: 0; right: calc(3ch + 20px); border-left: 1px solid var(--rule); }
.cell.here .cell-main::after { border-color: color-mix(in oklab, var(--plate-ink) 25%, var(--plate)); }
.tag { width: 8px; height: 8px; border-radius: 2px; background: var(--tag); }
.name { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fold-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cell-main:not(button) { grid-template-columns: 8px minmax(0, 1fr); }
.count { text-align: right; padding-left: 10px; }
.cell-empty .name { color: var(--text-3); }
.cell-empty .count { opacity: 0.6; }

/* The cubby this window holds wears the enamel plate. */
.cell.here .cell-main { background: var(--plate); color: var(--plate-ink); }
.cell.here .count { color: color-mix(in oklab, var(--plate-ink) 70%, var(--plate)); }
.cell.here .tag { background: var(--plate-ink); box-shadow: none; }

.slips { display: flex; padding-right: 2px; }
.slips :deep(.fav) { margin-left: -4px; outline: 1.5px solid var(--ground); position: relative; transform: rotate(-4deg); }
.slips :deep(.fav:nth-child(2)) { transform: translateY(-1px) rotate(3deg); }
.slips :deep(.fav:nth-child(3)) { transform: rotate(-1deg); }
.cell:hover .slips :deep(.fav), .cell.selected .slips :deep(.fav) { outline-color: var(--cell-hi); }
.cell.here .slips :deep(.fav) { outline-color: var(--plate); }
.elsewhere { width: 13px; height: 13px; color: var(--text-3); margin-left: 6px; align-self: center; }

.swap {
  position: absolute; right: calc(3ch + 26px);
  opacity: 0; background: var(--cell-hi);
  transition: opacity 100ms;
}
.cell:hover .swap, .swap:focus-visible { opacity: 1; }
.cell:hover .slips { visibility: hidden; }

.cell.over .cell-main { outline: 2px solid var(--plate); outline-offset: -2px; }
.cell.lifting { opacity: 0.4; }
.empty-shelf { padding: 8px 12px; font-size: 12px; color: var(--text-3); }

.bottom { display: flex; gap: 4px; padding: 8px; border-top: 1px solid var(--rule); }
.bottom .btn { flex: 1; justify-content: center; }
</style>
