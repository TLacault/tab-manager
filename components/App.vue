<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { browser } from 'wxt/browser';
import { ArrowRight, Maximize2, Plus, Search, Settings as SettingsIcon, Upload } from '@lucide/vue';
import Backdrop from './Backdrop.vue';
import Rack from './Rack.vue';
import WorkspaceView from './WorkspaceView.vue';
import Palette from './Palette.vue';
import Settings from './Settings.vue';
import { boundId, initStore, selected, store, transition } from '@/composables/store';
import { attempt, dismiss, toast, toasts } from '@/composables/toast';
import { call } from '@/utils/rpc';

const props = defineProps<{ surface: 'dashboard' | 'sidepanel' }>();

const mq = matchMedia('(max-width: 700px)');
const narrow = ref(mq.matches);
mq.addEventListener('change', (e) => (narrow.value = e.matches));
/** In narrow layouts the rack and a workspace take turns. */
const showDetail = ref(props.surface === 'dashboard');

const firstName = ref('');
const loose = computed(() => store.liveTabs.length);

function select(id: string) {
  if (store.selectedId === id && showDetail.value) return;
  transition(() => {
    store.selectedId = id;
    showDetail.value = true;
  });
}
const back = () => transition(() => (showDetail.value = false));

async function saveWindow(name?: string) {
  const id = await attempt(() => call<string>('createWorkspace', name?.trim() || 'This window', null, store.windowId, true));
  if (!id) return;
  select(id);
  if (!name?.trim()) store.renaming = id;
}
async function newWorkspace() {
  const id = await attempt(() => call<string>('createWorkspace', 'New workspace', null));
  if (id) { select(id); store.renaming = id; }
}
const openDashboard = () => browser.tabs.create({ url: browser.runtime.getURL('/dashboard.html') });

const actions = computed(() => [
  ...(!boundId.value && loose.value ? [{ title: 'Save this window as a workspace', hint: `${loose.value} tabs`, run: () => saveWindow() }] : []),
  { title: 'New workspace', hint: 'N', run: newWorkspace },
  { title: 'New folder', run: async () => { const id = await attempt(() => call<string>('createFolder', 'New folder')); if (id) { showDetail.value = false; store.renaming = id; } } },
  ...(props.surface === 'sidepanel' ? [{ title: 'Open full dashboard', run: openDashboard }] : []),
  { title: 'Settings, backups and shortcuts', run: () => (store.settingsOpen = true) },
]);

const mod = navigator.platform.toLowerCase().includes('mac') ? '⌘' : 'Ctrl';

function onKey(e: KeyboardEvent) {
  const typing = (e.target as HTMLElement).closest('input, textarea, [contenteditable]');
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    store.paletteOpen = !store.paletteOpen;
  } else if (!typing && !store.paletteOpen && !store.settingsOpen && !e.metaKey && !e.ctrlKey && !e.altKey) {
    if (e.key === '/') { e.preventDefault(); store.paletteOpen = true; }
    if (e.key === 'n' && store.state.workspaces.length) { e.preventDefault(); newWorkspace(); }
  }
}
onMounted(async () => {
  await initStore();
  document.title = props.surface === 'dashboard' ? 'YATM' : 'YATM';
  addEventListener('keydown', onKey);
});
onUnmounted(() => removeEventListener('keydown', onKey));
</script>

<template>
  <Backdrop />
  <div v-if="store.ready" class="app" :class="[surface, { narrow }]">
    <!-- First run -->
    <main v-if="!store.state.workspaces.length" class="welcome">
      <div class="welcome-box">
        <p class="mono kicker"><span class="tag-dot pulse" /> yatm <span class="accent">v2</span></p>
        <h1 class="display">One window.<br />One project.</h1>
        <p class="lede">
          A workspace keeps a project's tabs and the links you always come back to.
          Switch, and this window's tabs swap in one move. Every change saves as you go.
        </p>
        <form class="name" @submit.prevent="saveWindow(firstName)">
          <label for="first-name" class="sr">Workspace name</label>
          <input id="first-name" v-model="firstName" class="field" placeholder="Name this window, e.g. Client site" autofocus />
          <button class="btn primary" type="submit">
            {{ loose ? `Save ${loose} tab${loose > 1 ? 's' : ''}` : 'Create workspace' }} <ArrowRight />
          </button>
        </form>
        <dl class="facts mono">
          <dt>tabs here</dt><dd>{{ String(loose).padStart(2, '0') }}</dd>
          <dt>storage</dt><dd>this browser only</dd>
          <dt>backup</dt><dd><button class="link" @click="store.settingsOpen = true"><Upload /> import a v1 or v2 file</button></dd>
        </dl>
      </div>
    </main>

    <template v-else>
      <Transition :name="narrow ? 'slide-back' : ''">
        <Rack v-if="!narrow || !showDetail || !selected" class="side-pane" @select="select" />
      </Transition>
      <main v-if="(!narrow || showDetail) && selected" class="main">
        <Transition name="banner">
          <div v-if="!boundId && loose" class="unbound glass" role="status">
            <span class="tag-dot pulse" />
            <span class="unbound-text">This window's <b>{{ loose }} tabs</b> aren't in a workspace yet.</span>
            <button class="btn primary" @click="saveWindow()">Save as workspace</button>
          </div>
        </Transition>
        <WorkspaceView :key="selected.id" :ws="selected" :narrow="narrow" @back="back" />
      </main>
      <main v-else-if="!narrow" class="main idle">
        <p class="mono">select a workspace</p>
      </main>

      <!-- The dock: the portfolio's bottom glass pill -->
      <nav class="dock glass" aria-label="Actions">
        <button class="dock-btn" @click="store.paletteOpen = true"><Search /> <span>Search</span> <kbd>{{ mod }} K</kbd></button>
        <span class="dock-sep" />
        <button class="dock-btn" title="New workspace (N)" @click="newWorkspace"><Plus /> <span>New</span></button>
        <button v-if="surface === 'sidepanel'" class="dock-btn icon" aria-label="Open full view" title="Open full view" @click="openDashboard"><Maximize2 /></button>
        <button class="dock-btn icon" aria-label="Settings" title="Settings" @click="store.settingsOpen = true"><SettingsIcon /></button>
      </nav>
    </template>

    <Palette :actions="actions" @select="select" />
    <Settings />

    <TransitionGroup tag="ol" name="toast" class="toasts" aria-live="polite">
      <li v-for="t in toasts" :key="t.id" class="glass" :class="t.tone" :role="t.tone === 'error' ? 'alert' : 'status'">
        <span class="toast-dot pulse" />
        <span class="toast-text">{{ t.text }}</span>
        <button v-if="t.action" class="toast-act" @click="t.action.run(); dismiss(t.id)">{{ t.action.label }}</button>
      </li>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.app { height: 100%; display: grid; grid-template-columns: 272px minmax(0, 1fr); gap: 0; padding: 12px 0 12px 12px; }
.app.narrow { grid-template-columns: minmax(0, 1fr); padding: 8px; }
.main { min-width: 0; min-height: 0; display: flex; flex-direction: column; view-transition-name: main; }
.main > :last-child { flex: 1; min-height: 0; }
.idle { display: grid; place-items: center; color: var(--fg-2); }

.unbound {
  display: flex; align-items: center; gap: 12px;
  margin: 4px 28px 0; padding: 6px 6px 6px 18px;
  border-radius: 999px; font-size: 13.5px; color: var(--text-2);
}
.unbound b { color: var(--fg); font-weight: 650; }
.unbound-text { flex: 1; min-width: 0; }
.unbound .btn { height: 34px; }
.narrow .unbound { margin: 4px 4px 0; }
.banner-enter-active, .banner-leave-active { transition: opacity var(--med) var(--ease), transform var(--med) var(--ease), filter var(--med); }
.banner-enter-from, .banner-leave-to { opacity: 0; transform: translateY(-8px); filter: blur(4px); }

.narrow .side-pane, .narrow .main { grid-area: 1 / 1; }
.slide-back-enter-active, .slide-back-leave-active { transition: opacity var(--med) var(--ease), transform 450ms var(--ease), filter var(--med); }
.slide-back-enter-from, .slide-back-leave-to { opacity: 0; transform: translateX(-16px); filter: blur(6px); }

/* Dock */
.dock {
  position: fixed; z-index: 20; left: 50%; bottom: 18px; translate: -50% 0;
  display: flex; align-items: center; gap: 4px;
  height: 52px; padding: 0 8px; border-radius: 999px;
  animation: dock-in 700ms var(--ease) 200ms both;
}
.app:not(.narrow) .dock { margin-left: 142px; }
@keyframes dock-in { from { opacity: 0; translate: -50% 20px; filter: blur(8px); } }
.dock-btn {
  display: inline-flex; align-items: center; gap: 8px;
  height: 38px; padding: 0 14px; border-radius: 999px;
  font-size: 14px; font-weight: 500; color: var(--fg);
  transition: background var(--fast), color var(--fast);
}
.dock-btn:hover { background: rgb(255 255 255 / 0.1); color: var(--accent); }
.dock-btn svg { width: 16px; height: 16px; }
.dock-btn.icon { width: 38px; padding: 0; justify-content: center; }
.dock-btn kbd { margin-left: 4px; }
.dock-sep { width: 1px; height: 18px; background: rgb(255 255 255 / 0.16); margin: 0 4px; }
.narrow .dock { left: 8px; right: 8px; translate: none; bottom: 8px; justify-content: space-between; animation-name: dock-in-narrow; }
@keyframes dock-in-narrow { from { opacity: 0; translate: 0 20px; filter: blur(8px); } }
.narrow .dock kbd, .narrow .dock-sep { display: none; }

/* Welcome */
.welcome { grid-column: 1 / -1; display: grid; align-items: center; padding: 6vh max(24px, 7vw); }
.welcome-box { max-width: 920px; display: flex; flex-direction: column; align-items: flex-start; gap: 28px; }
.welcome-box > * { animation: reveal 900ms var(--ease) both; }
.welcome-box > :nth-child(2) { animation-delay: 80ms; }
.welcome-box > :nth-child(3) { animation-delay: 180ms; }
.welcome-box > :nth-child(4) { animation-delay: 260ms; }
.welcome-box > :nth-child(5) { animation-delay: 340ms; }
.kicker { display: inline-flex; align-items: center; gap: 10px; color: var(--fg-2); margin: 0; }
.kicker .accent { color: var(--accent); }
.welcome h1 { margin: 0; font-size: clamp(48px, 9vw, 128px); }
.lede { margin: 0; font-size: 18px; line-height: 1.45; max-width: 44ch; color: var(--text-2); }
.name { display: flex; gap: 10px; width: min(560px, 100%); }
.name .btn { height: 44px; padding: 0 22px; }
.facts { display: grid; grid-template-columns: max-content 1fr; gap: 4px 28px; margin: 12px 0 0; color: var(--fg-2); }
.facts dd { margin: 0; color: var(--fg); }
.link { display: inline-flex; align-items: center; gap: 6px; color: var(--accent); font: inherit; }
.link:hover { text-decoration: underline; text-underline-offset: 4px; }
.link svg { width: 13px; height: 13px; }
@media (max-width: 560px) { .name { flex-direction: column; } .name .btn { justify-content: center; } }

/* Toasts: glass pills above the dock, like the portfolio's presence widget */
.toasts {
  position: fixed; left: 50%; bottom: 84px; translate: -50% 0;
  margin: 0; padding: 0; list-style: none;
  display: flex; flex-direction: column; gap: 8px; align-items: center;
  z-index: 30; max-width: calc(100vw - 24px);
}
.app:not(.narrow) .toasts { margin-left: 142px; }
.toasts li {
  display: flex; align-items: center; gap: 12px;
  height: 44px; padding: 0 6px 0 18px; border-radius: 999px;
  font-size: 13px;
}
.toasts li:not(:has(.toast-act)) { padding-right: 20px; }
.toast-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); flex: none; }
.toasts li.error .toast-dot { background: var(--danger); }
.toast-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.toast-act { height: 32px; padding: 0 14px; border-radius: 999px; background: var(--accent); color: var(--ink); font-weight: 700; font-stretch: 112.5%; transition: background var(--fast); }
.toast-act:hover { background: var(--accent-hover); }
.toast-enter-active { transition: opacity 400ms var(--ease), transform 500ms var(--ease), filter 400ms; }
.toast-leave-active { transition: opacity 250ms, transform 250ms, filter 250ms; }
.toast-enter-from { opacity: 0; transform: translateY(14px) scale(0.96); filter: blur(6px); }
.toast-leave-to { opacity: 0; transform: scale(0.96); filter: blur(4px); }
.toast-move { transition: transform 400ms var(--ease); }
</style>
