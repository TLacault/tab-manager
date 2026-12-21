<script setup lang="ts">
import { computed, ref } from 'vue';
import { AppWindow, ArrowRightLeft, ChevronRight, FolderPlus, Pencil, Plus, Trash2 } from '@lucide/vue';
import InlineEdit from './InlineEdit.vue';
import { boundId, store, windowOf } from '@/composables/store';
import { attempt, toast } from '@/composables/toast';
import { acceptsLinks, dragging, endDrag, readDrop, startDrag } from '@/composables/dnd';
import { call } from '@/utils/rpc';
import { COLORS, type Workspace } from '@/utils/types';

const emit = defineEmits<{ select: [id: string] }>();

const groups = computed(() => {
  const s = store.state;
  return [
    { folder: null, items: s.workspaces.filter((w) => !w.folderId || !s.folders.some((f) => f.id === w.folderId)) },
    ...s.folders.map((f) => ({ folder: f, items: s.workspaces.filter((w) => w.folderId === f.id) })),
  ];
});
const count = (w: Workspace) => (w.id === boundId.value ? store.liveTabs.length : w.tabs.length);
const pad = (n: number) => String(n).padStart(2, '0');
const total = computed(() => store.state.workspaces.length);

async function switchTo(id: string) {
  const r = await attempt(() => call<{ rescued?: string }>('switchTo', store.windowId, id));
  if (r?.rescued) toast(`Unsaved tabs kept as "${r.rescued}"`);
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
  toast(`Deleted folder "${name}"`, { action: { label: 'Undo', run: () => call('undo') } });
}

function onKey(e: KeyboardEvent) {
  const items = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[data-item]')];
  const i = items.indexOf(document.activeElement as HTMLElement);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    items[Math.max(0, Math.min(items.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus();
  }
}
function onItemKey(e: KeyboardEvent, w: Workspace) {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); switchTo(w.id); }
  if (e.key === 'F2') { e.preventDefault(); store.renaming = w.id; }
}

// drag and drop
const over = ref<string | null>(null);
function dragOverItem(e: DragEvent, w: Workspace) {
  const d = dragging.value;
  if (d?.kind === 'workspace' ? d.wsId === w.id : !acceptsLinks(e)) return;
  e.preventDefault();
  over.value = `ws:${w.id}`;
}
async function dropOnItem(e: DragEvent, w: Workspace) {
  e.preventDefault();
  over.value = null;
  const d = readDrop(e);
  endDrag();
  if (!d) return;
  if (d.kind === 'workspace') return attempt(() => call('moveWorkspace', d.wsId, w.folderId, w.id));
  if (d.kind === 'tab') {
    if (w.id === boundId.value) return;
    await attempt(() => call('sendTab', d.tabId, w.id));
    return toast(`Moved to ${w.name}`);
  }
  if (d.wsId) await attempt(() => call('moveLink', { wsId: d.wsId, collId: d.collId, linkId: d.linkId }, { wsId: w.id, collId: w.collections[0]?.id ?? null }));
  else await attempt(() => call('saveLink', w.id, null, { url: d.url, title: d.title }));
  toast(`Saved to ${w.name}`);
}
function dragOverGroup(e: DragEvent, key: string) {
  if (dragging.value?.kind !== 'workspace') return;
  e.preventDefault();
  over.value = key;
}
function dropOnGroup(e: DragEvent, folderId: string | null) {
  e.preventDefault();
  over.value = null;
  const d = dragging.value;
  endDrag();
  if (d?.kind === 'workspace') attempt(() => call('moveWorkspace', d.wsId, folderId, null));
}
</script>

<template>
  <nav class="side glass" aria-label="Workspaces">
    <header class="brand">
      <span class="logo" aria-hidden="true">
        <svg viewBox="0 0 16 16"><rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1.5" /><rect x="9" y="1.5" width="5.5" height="5.5" rx="1.5" opacity=".55" /><rect x="1.5" y="9" width="5.5" height="5.5" rx="1.5" opacity=".55" /><rect x="9" y="9" width="5.5" height="5.5" rx="1.5" opacity=".3" /></svg>
      </span>
      <span class="brand-name display">YATM</span>
      <span class="mono brand-meta">workspaces <span class="num">{{ pad(total) }}</span></span>
    </header>

    <div class="scroll" @keydown="onKey">
      <section
        v-for="g in groups" :key="g.folder?.id ?? 'root'"
        class="group" :class="{ over: over === `g:${g.folder?.id ?? 'root'}` }"
        @dragover="dragOverGroup($event, `g:${g.folder?.id ?? 'root'}`)"
        @dragleave.self="over = null"
        @drop="dropOnGroup($event, g.folder?.id ?? null)"
      >
        <div class="group-head mono">
          <template v-if="g.folder">
            <div v-if="store.renaming === g.folder.id" class="group-toggle">
              <InlineEdit :value="g.folder.name" editing label="Folder name"
                @save="(v) => call('updateFolder', g.folder!.id, { name: v })" @done="store.renaming = null" />
            </div>
            <button v-else class="group-toggle" :aria-expanded="!g.folder.collapsed"
              @click="call('updateFolder', g.folder.id, { collapsed: !g.folder.collapsed })">
              <ChevronRight class="chev" />
              <span class="group-name">{{ g.folder.name.toLowerCase() }}</span>
              <span class="num">{{ pad(g.items.length) }}</span>
            </button>
            <div class="group-actions">
              <button class="icon-btn" aria-label="New workspace in folder" title="New workspace" @click="newWorkspace(g.folder.id)"><Plus /></button>
              <button class="icon-btn" aria-label="Rename folder" title="Rename" @click="store.renaming = g.folder.id"><Pencil /></button>
              <button class="icon-btn danger" aria-label="Delete folder" title="Delete folder" @click="deleteFolder(g.folder.id, g.folder.name)"><Trash2 /></button>
            </div>
          </template>
          <template v-else>
            <span class="group-toggle static"><span class="group-name">all</span><span class="num">{{ pad(g.items.length) }}</span></span>
            <div class="group-actions">
              <button class="icon-btn" aria-label="New folder" title="New folder" @click="newFolder"><FolderPlus /></button>
              <button class="icon-btn" aria-label="New workspace" title="New workspace (N)" @click="newWorkspace()"><Plus /></button>
            </div>
          </template>
        </div>

        <div class="collapse" :class="{ closed: g.folder?.collapsed }">
          <div>
            <TransitionGroup tag="ul" name="row" class="items">
              <li
                v-for="w in g.items" :key="w.id"
                class="item"
                :class="{
                  selected: store.selectedId === w.id,
                  here: boundId === w.id,
                  over: over === `ws:${w.id}`,
                  lifting: dragging?.kind === 'workspace' && dragging.wsId === w.id,
                }"
                :style="{ '--c': COLORS[w.color % COLORS.length] }"
                draggable="true"
                @dragstart="startDrag($event, { kind: 'workspace', wsId: w.id })"
                @dragend="endDrag(); over = null"
                @dragover="dragOverItem($event, w)"
                @dragleave="over = null"
                @drop.stop="dropOnItem($event, w)"
              >
                <div v-if="store.renaming === w.id" class="nav-item">
                  <span class="tag-dot" />
                  <InlineEdit :value="w.name" editing label="Workspace name"
                    @save="(v) => call('updateWorkspace', w.id, { name: v })" @done="store.renaming = null" />
                </div>
                <button
                  v-else data-item class="nav-item"
                  :aria-current="store.selectedId === w.id ? 'page' : undefined"
                  @click="emit('select', w.id)" @dblclick="switchTo(w.id)" @keydown="onItemKey($event, w)"
                >
                  <span class="tag-dot" :class="{ pulse: boundId === w.id }" />
                  <span class="label">{{ w.name }}</span>
                  <span v-if="boundId === w.id" class="mono here-label">here</span>
                  <AppWindow v-else-if="windowOf(w.id) !== null" class="elsewhere" aria-label="Open in another window" />
                  <span class="num count">{{ pad(count(w)) }}</span>
                </button>
                <button
                  v-if="boundId !== w.id && store.renaming !== w.id" class="icon-btn swap"
                  :aria-label="`Switch this window to ${w.name}`" title="Switch this window (double-click)"
                  @click="switchTo(w.id)"
                ><ArrowRightLeft /></button>
              </li>
            </TransitionGroup>
            <p v-if="g.folder && !g.items.length" class="empty mono">drag workspaces here</p>
          </div>
        </div>
      </section>
    </div>
  </nav>
</template>

<style scoped>
.side {
  display: flex; flex-direction: column;
  height: 100%; min-height: 0;
  border-radius: 24px;
  padding: 0 10px;
  animation: side-in 800ms var(--ease) both;
}
@keyframes side-in { from { opacity: 0; translate: -12px 0; filter: blur(8px); } }
.brand { display: flex; align-items: center; gap: 10px; height: 64px; padding: 0 8px; }
.logo { width: 26px; height: 26px; display: grid; place-items: center; border-radius: 8px; background: var(--accent); box-shadow: 0 8px 24px -6px var(--accent); }
.logo svg { width: 14px; height: 14px; fill: var(--ink); }
.brand-name { font-size: 17px; line-height: 1; }
.brand-meta { margin-left: auto; color: var(--fg-2); }

.nav-item {
  position: relative;
  width: 100%; height: 40px;
  display: flex; align-items: center; gap: 12px;
  padding: 0 14px;
  border-radius: 999px;
  color: var(--text-2);
  font-size: 14.5px; font-weight: 500;
  text-align: left;
  transition: background var(--fast), color var(--fast);
}
button.nav-item:hover { background: var(--hover); color: var(--fg); }
.nav-item .label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.scroll { flex: 1; min-height: 0; overflow-y: auto; margin: 0 -10px; padding: 4px 10px 84px; }
.group { border-radius: 18px; transition: background var(--fast); }
.group + .group { margin-top: 18px; }
.group.over { background: var(--accent-soft); }
.group-head { display: flex; align-items: center; height: 30px; padding: 0 4px 0 14px; color: var(--fg-2); }
.group-toggle { display: inline-flex; align-items: center; gap: 8px; min-width: 0; margin-right: auto; color: var(--fg-2); font: inherit; transition: color var(--fast); }
button.group-toggle:hover { color: var(--fg); }
.group-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chev { width: 12px; height: 12px; flex: none; margin-left: -18px; transform: rotate(90deg); transition: transform var(--med) var(--ease); }
.group-toggle[aria-expanded='false'] .chev { transform: none; }
.group-actions { display: flex; opacity: 0; transition: opacity var(--fast); }
.group-head:hover .group-actions, .group-head:focus-within .group-actions { opacity: 1; }
.group-actions .icon-btn { width: 26px; height: 26px; }
.group-actions svg { width: 14px; height: 14px; }

.items { position: relative; list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
.item { position: relative; }
.item.selected .nav-item { background: rgb(255 255 255 / 0.1); color: var(--fg); box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.08); }
.item.here .label { color: var(--fg); }
.here-label { color: var(--accent); font-size: 11px; }
.item.over .nav-item { box-shadow: inset 0 0 0 1px var(--accent); background: var(--accent-soft); }
.item.lifting { opacity: 0.4; }
.count { min-width: 2ch; text-align: right; transition: opacity var(--fast); }
.item:not(.here) .count { color: var(--fg-2); }
.elsewhere { width: 14px; height: 14px; color: var(--fg-2); flex: none; }
.swap {
  position: absolute; right: 5px; top: 5px;
  background: var(--accent); color: var(--ink);
  opacity: 0; transform: scale(0.8);
  transition: opacity var(--fast), transform var(--med) var(--ease);
}
.swap:hover { background: var(--accent-hover); color: var(--ink); }
.item:hover .swap, .swap:focus-visible { opacity: 1; transform: none; }
.item:hover .count, .item:hover .elsewhere { opacity: 0; }
.empty { margin: 2px 0 4px; padding: 8px 14px; color: var(--fg-2); }
</style>
