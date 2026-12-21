<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { browser } from 'wxt/browser';
import { CornerDownLeft, Search } from '@lucide/vue';
import Favicon from './Favicon.vue';
import { boundId, OWN, store, windowOf, type Tab } from '@/composables/store';
import { attempt, toast } from '@/composables/toast';
import { call } from '@/utils/rpc';
import { rank } from '@/utils/search';
import { hostOf, isSyncable } from '@/utils/state';
import { COLORS } from '@/utils/types';

const props = defineProps<{ actions: { title: string; hint?: string; run: () => void }[] }>();
const emit = defineEmits<{ select: [id: string] }>();

interface Item {
  key: string;
  title: string;
  sub: string;
  url?: string;
  icon?: string;
  color?: string;
  run: (background: boolean) => unknown;
}

const mod = navigator.platform.toLowerCase().includes('mac') ? '⌘' : 'Ctrl';
const dlg = ref<HTMLDialogElement>();
const input = ref<HTMLInputElement>();
const q = ref('');
const cursor = ref(0);
const allTabs = ref<Tab[]>([]);

watch(() => store.paletteOpen, async (open) => {
  if (!open) return dlg.value?.open && dlg.value.close();
  q.value = '';
  cursor.value = 0;
  allTabs.value = (await browser.tabs.query({})).filter((t) => isSyncable(t.url, OWN));
  dlg.value?.showModal();
  await nextTick();
  input.value?.focus();
});

const wsName = (id: string) => store.state.workspaces.find((w) => w.id === id)?.name ?? '';
const close = () => (store.paletteOpen = false);

const groups = computed(() => {
  const s = store.state;
  const query = q.value;
  const openLink = (url: string) => (bg: boolean) =>
    bg ? browser.tabs.create({ url, active: false, windowId: store.windowId }) : call('openUrl', url, store.windowId);

  const workspaces: Item[] = s.workspaces.map((w) => ({
    key: `w${w.id}`, title: w.name, color: COLORS[w.color % COLORS.length],
    sub: w.id === boundId.value ? 'This window' : windowOf(w.id) !== null ? 'Other window' : `${w.tabs.length} tabs`,
    run: (bg) => (bg ? (emit('select', w.id), undefined) : attempt(async () => {
      const r = await call<{ rescued?: string }>('switchTo', store.windowId, w.id);
      if (r?.rescued) toast(`Your unsaved tabs were kept as "${r.rescued}".`);
    })),
  }));

  const tabs: Item[] = allTabs.value.map((t) => ({
    key: `t${t.id}`, title: t.title || t.url!, url: t.url, icon: t.favIconUrl,
    sub: `${hostOf(t.url!)} · ${wsName(store.bindings[t.windowId!] ?? '') || 'open'}`,
    run: async () => {
      await browser.tabs.update(t.id!, { active: true });
      await browser.windows.update(t.windowId!, { focused: true });
    },
  }));

  const seen = new Set(allTabs.value.map((t) => t.url));
  const saved: Item[] = [];
  for (const w of s.workspaces) {
    for (const l of w.tabs) if (!seen.has(l.url)) { seen.add(l.url); saved.push({ key: `s${l.id}`, title: l.title, url: l.url, icon: l.icon, sub: `${w.name} · tab`, run: openLink(l.url) }); }
    for (const c of w.collections) for (const l of c.links) {
      if (seen.has(l.url)) continue;
      seen.add(l.url);
      saved.push({ key: `s${l.id}`, title: l.title, url: l.url, icon: l.icon, sub: `${w.name} › ${c.name}`, run: openLink(l.url) });
    }
  }

  const actions: Item[] = props.actions.map((a, i) => ({ key: `a${i}`, title: a.title, sub: a.hint ?? '', run: a.run }));
  const text = (i: Item) => `${i.title} ${i.url ? hostOf(i.url) : ''} ${i.sub}`;

  if (!query.trim()) {
    const lookup = (url: string) => [...allTabs.value.map((t) => ({ url: t.url!, title: t.title!, icon: t.favIconUrl })), ...saved].find((x) => x.url === url);
    const favs: Item[] = s.favorites.slice(0, 6).map((url) => {
      const hit = lookup(url);
      return { key: `f${url}`, title: hit?.title ?? url, url, icon: hit?.icon, sub: hostOf(url), run: openLink(url) };
    });
    const recents: Item[] = s.recents.filter((r) => !s.favorites.includes(r.url)).slice(0, 5).map((r) => ({
      key: `r${r.url}`, title: r.title, url: r.url, icon: r.icon, sub: `${hostOf(r.url)} · ${wsName(r.workspaceId)}`, run: openLink(r.url),
    }));
    return [
      { name: 'Favourites', items: favs },
      { name: 'Recent', items: recents },
      { name: 'Workspaces', items: workspaces.slice(0, 9) },
      { name: 'Actions', items: actions },
    ].filter((g) => g.items.length);
  }
  return [
    { name: 'Workspaces', items: rank(workspaces, query, text, 4) },
    { name: 'Open tabs', items: rank(tabs, query, text, 6) },
    { name: 'Saved', items: rank(saved, query, text, 8) },
    { name: 'Actions', items: rank(actions, query, text, 3) },
  ].filter((g) => g.items.length);
});

const flat = computed(() => groups.value.flatMap((g) => g.items));
watch(q, () => (cursor.value = 0));

function move(d: number) {
  const n = flat.value.length;
  if (!n) return;
  cursor.value = (cursor.value + d + n) % n;
  nextTick(() => dlg.value?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }));
}
async function choose(item: Item | undefined, background = false) {
  if (!item) return;
  close();
  await item.run(background);
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowDown' || (e.ctrlKey && e.key === 'n')) { e.preventDefault(); move(1); }
  else if (e.key === 'ArrowUp' || (e.ctrlKey && e.key === 'p')) { e.preventDefault(); move(-1); }
  else if (e.key === 'Enter') { e.preventDefault(); choose(flat.value[cursor.value], e.metaKey || e.ctrlKey); }
}
</script>

<template>
  <dialog ref="dlg" class="palette" aria-label="Search" @close="store.paletteOpen = false" @click.self="close">
    <div class="box" @keydown="onKey">
      <label class="bar">
        <Search />
        <input
          ref="input" v-model="q" type="text" placeholder="Search tabs, saved links, workspaces, actions"
          role="combobox" aria-expanded="true" aria-controls="palette-list" autocomplete="off" spellcheck="false"
          :aria-activedescendant="flat[cursor] ? `p-${flat[cursor]!.key}` : undefined"
        />
        <kbd>esc</kbd>
      </label>
      <div id="palette-list" class="results" role="listbox">
        <template v-for="g in groups" :key="g.name">
          <div class="group" role="presentation">{{ g.name }}</div>
          <div
            v-for="item in g.items" :id="`p-${item.key}`" :key="item.key"
            class="item" role="option" :aria-selected="flat[cursor] === item"
            @mousemove="cursor = flat.indexOf(item)" @click="choose(item, $event.metaKey || $event.ctrlKey)"
          >
            <span v-if="item.color" class="avatar" :style="{ '--c': item.color }">{{ [...item.title.trim()][0]?.toUpperCase() }}</span>
            <Favicon v-else-if="item.url" :url="item.url" :icon="item.icon" />
            <span v-else class="swatch action" />
            <span class="title">{{ item.title }}</span>
            <span class="sub">{{ item.sub }}</span>
            <CornerDownLeft class="enter" />
          </div>
        </template>
        <p v-if="!flat.length" class="none">Nothing matches "{{ q }}". Try part of a site name or a workspace.</p>
      </div>
      <footer class="foot">
        <span><kbd>↑</kbd><kbd>↓</kbd> move</span>
        <span><kbd>↵</kbd> open / switch</span>
        <span><kbd>{{ mod }}</kbd><kbd>↵</kbd> background tab / view workspace</span>
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
.palette {
  padding: 0; border: 0; background: none; color: var(--text);
  width: min(640px, calc(100vw - 24px));
  max-height: min(520px, calc(100vh - 80px));
  margin: max(12vh, 12px) auto auto;
  overflow: visible;
  opacity: 1; transform: none;
  transition: opacity var(--fast) var(--ease), transform var(--med) var(--ease), display var(--med) allow-discrete, overlay var(--med) allow-discrete;
}
@starting-style { .palette[open] { opacity: 0; transform: translateY(-6px) scale(0.98); } }
.palette::backdrop { background: rgb(0 0 0 / 0.45); transition: opacity var(--med) var(--ease), display var(--med) allow-discrete, overlay var(--med) allow-discrete; }
@starting-style { .palette[open]::backdrop { opacity: 0; } }
.box {
  display: flex; flex-direction: column;
  max-height: inherit;
  background: var(--surface); border-radius: 12px;
  box-shadow: var(--shadow-pop);
  overflow: hidden;
}
.bar { display: flex; align-items: center; gap: 10px; padding: 0 16px; height: 52px; border-bottom: 1px solid var(--border); }
.bar svg { width: 16px; height: 16px; color: var(--text-3); flex: none; }
.bar input { flex: 1; font-size: 15px; min-width: 0; }
.bar input::placeholder { color: var(--text-3); }
.bar input:focus-visible { outline: none; }
.results { overflow-y: auto; padding: 6px; scroll-padding: 8px; }
.group { padding: 10px 10px 4px; font-size: 11.5px; font-weight: 500; color: var(--text-3); }
.item {
  position: relative;
  display: flex; align-items: center; gap: 10px;
  height: 38px; padding: 0 10px; border-radius: 8px;
  cursor: pointer;
  transition: background 80ms;
}
.item[aria-selected='true'] { background: var(--active); }
.item[aria-selected='true'] .enter { opacity: 1; transform: none; }
.swatch { width: 16px; height: 16px; border-radius: 5px; flex: none; }
.swatch.action { background: var(--active); width: 16px; height: 16px; border-radius: 5px; }
.title { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sub { flex: 1 1 0; min-width: 0; color: var(--text-3); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.enter { width: 14px; height: 14px; color: var(--text-3); opacity: 0; transform: translateX(-3px); flex: none; transition: opacity var(--fast), transform var(--med) var(--ease); }
.none { padding: 28px 12px; margin: 0; color: var(--text-3); text-align: center; }
.foot { display: flex; gap: 16px; padding: 10px 16px; border-top: 1px solid var(--border); font-size: 11.5px; color: var(--text-3); white-space: nowrap; overflow: hidden; background: var(--surface-2); }
.foot kbd { margin-right: 3px; }
@media (max-width: 520px) { .foot span:last-child { display: none; } .palette { margin-top: 8px; } }
</style>
