<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { browser } from 'wxt/browser';
import { ArrowRight, Upload, Layers } from '@lucide/vue';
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

watch(() => store.state.theme, (t) => {
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  const mode = t === 'system' ? (dark ? 'dark' : 'light') : t;
  document.documentElement.dataset.theme = mode;
  localStorage.setItem('yatm.theme', t);
});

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
  <div v-if="store.ready" class="app" :class="[surface, { narrow }]">
    <!-- First run -->
    <main v-if="!store.state.workspaces.length" class="welcome">
      <div class="welcome-box">
        <span class="mark"><Layers /></span>
        <h1>Give every project its own window</h1>
        <p>
          A workspace keeps a project's tabs and the links you always come back to.
          Switch workspace and this window's tabs swap in one move. Every change saves as you go.
        </p>
        <form class="name" @submit.prevent="saveWindow(firstName)">
          <label for="first-name" class="sr">Workspace name</label>
          <input id="first-name" v-model="firstName" class="field" placeholder="Name this window, e.g. Client site" autofocus />
          <button class="btn primary" type="submit">
            {{ loose ? `Save ${loose} tab${loose > 1 ? 's' : ''}` : 'Create workspace' }} <ArrowRight />
          </button>
        </form>
        <button class="btn ghost import" @click="store.settingsOpen = true"><Upload /> Import a backup</button>
      </div>
    </main>

    <template v-else>
      <Transition :name="narrow ? 'slide-back' : ''">
        <Rack v-if="!narrow || !showDetail || !selected" class="side-pane" :expandable="surface === 'sidepanel'" @select="select" @expand="openDashboard" />
      </Transition>
      <main v-if="(!narrow || showDetail) && selected" class="main">
        <Transition name="banner">
          <div v-if="!boundId && loose" class="unbound" role="status">
            <span class="dot" />
            <span class="unbound-text">This window's <b>{{ loose }} tabs</b> aren't in a workspace yet.</span>
            <button class="btn" @click="saveWindow()">Save as workspace</button>
          </div>
        </Transition>
        <WorkspaceView :key="selected.id" :ws="selected" :narrow="narrow" @back="back" />
      </main>
      <main v-else-if="!narrow" class="main idle">
        <p>Select a workspace</p>
      </main>
    </template>

    <Palette :actions="actions" @select="select" />
    <Settings />

    <TransitionGroup tag="ol" name="toast" class="toasts" aria-live="polite">
      <li v-for="t in toasts" :key="t.id" :class="t.tone" :role="t.tone === 'error' ? 'alert' : 'status'">
        <span class="toast-dot" />
        <span>{{ t.text }}</span>
        <button v-if="t.action" class="toast-act" @click="t.action.run(); dismiss(t.id)">{{ t.action.label }}</button>
      </li>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.app { height: 100%; display: grid; grid-template-columns: 248px minmax(0, 1fr); }
.app.narrow { grid-template-columns: minmax(0, 1fr); }
.main { min-width: 0; min-height: 0; display: flex; flex-direction: column; background: var(--bg); view-transition-name: main; }
.main > :last-child { flex: 1; min-height: 0; }
.idle { display: grid; place-items: center; color: var(--text-3); }

.unbound {
  display: flex; align-items: center; gap: 10px;
  margin: 10px 12px 0; padding: 6px 6px 6px 12px;
  background: var(--accent-soft);
  border: 1px solid color-mix(in oklab, var(--accent) 30%, transparent);
  border-radius: var(--r-lg);
  font-size: 12.5px; color: var(--text-2);
}
.unbound b { color: var(--text); font-weight: 600; }
.unbound .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); flex: none; }
.unbound-text { flex: 1; min-width: 0; }
.unbound .btn { height: 26px; }
.banner-enter-active, .banner-leave-active { transition: opacity var(--med) var(--ease), transform var(--med) var(--ease); }
.banner-enter-from, .banner-leave-to { opacity: 0; transform: translateY(-6px); }

.narrow .side-pane { grid-area: 1 / 1; }
.narrow .main { grid-area: 1 / 1; }
.slide-back-enter-active, .slide-back-leave-active { transition: opacity var(--med) var(--ease), transform var(--med) var(--ease); }
.slide-back-enter-from, .slide-back-leave-to { opacity: 0; transform: translateX(-12px); }

.welcome { grid-column: 1 / -1; display: grid; place-items: center; padding: 24px; background: radial-gradient(60% 50% at 50% 0%, var(--accent-soft), transparent 70%), var(--bg); }
.welcome-box { width: min(460px, 100%); display: flex; flex-direction: column; align-items: center; text-align: center; gap: 14px; animation: rise 400ms var(--ease) both; }
@keyframes rise { from { opacity: 0; transform: translateY(8px); } }
.mark { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 12px; background: var(--accent); color: #fff; box-shadow: 0 8px 24px -6px color-mix(in oklab, var(--accent) 60%, transparent); }
.mark svg { width: 22px; height: 22px; }
.welcome h1 { margin: 8px 0 0; font-size: clamp(20px, 3.2vw, 26px); font-weight: 600; letter-spacing: -0.02em; line-height: 1.2; text-wrap: balance; }
.welcome p { margin: 0; color: var(--text-2); line-height: 1.6; max-width: 52ch; text-wrap: pretty; }
.name { display: flex; gap: 8px; width: 100%; margin-top: 8px; }
.name .field { height: 36px; font-size: 13.5px; }
.name .btn { height: 36px; padding: 0 14px; }
.import { color: var(--text-3); }
@media (max-width: 480px) { .name { flex-direction: column; } .name .btn { justify-content: center; } }

.toasts {
  position: fixed; right: 16px; bottom: 16px;
  margin: 0; padding: 0; list-style: none;
  display: flex; flex-direction: column; gap: 8px; align-items: flex-end;
  z-index: 10; max-width: calc(100vw - 32px);
}
.narrow .toasts { left: 12px; right: 12px; bottom: 12px; align-items: stretch; }
.toasts li {
  display: flex; align-items: center; gap: 10px;
  padding: 8px 8px 8px 12px; min-height: 40px;
  background: var(--surface-2); color: var(--text);
  border-radius: var(--r-lg); box-shadow: var(--shadow-pop);
  font-size: 12.5px; font-weight: 500;
}
.toast-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--green); flex: none; }
.toasts li.error .toast-dot { background: var(--danger); }
.toasts li > span:nth-child(2) { flex: 1; }
.toast-act { font-weight: 600; color: var(--accent); padding: 4px 8px; border-radius: var(--r); transition: background var(--fast); }
.toast-act:hover { background: var(--accent-soft); }
.toast-enter-active { transition: opacity var(--med) var(--ease), transform var(--med) var(--ease); }
.toast-leave-active { transition: opacity var(--fast), transform var(--fast); }
.toast-enter-from { opacity: 0; transform: translateY(8px) scale(0.98); }
.toast-leave-to { opacity: 0; transform: scale(0.98); }
.toast-move { transition: transform var(--med) var(--ease); }
</style>
