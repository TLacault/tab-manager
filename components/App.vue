<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { browser } from 'wxt/browser';
import { ArrowRight, Upload } from '@lucide/vue';
import Rack from './Rack.vue';
import WorkspaceView from './WorkspaceView.vue';
import Palette from './Palette.vue';
import Settings from './Settings.vue';
import { boundId, initStore, selected, store } from '@/composables/store';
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
  store.selectedId = id;
  showDetail.value = true;
}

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
    <!-- First run: name this window -->
    <main v-if="!store.state.workspaces.length" class="welcome">
      <div class="welcome-box">
        <span class="plate">Y</span>
        <h1>One window, one project.</h1>
        <p>
          A workspace holds a project's tabs and the links you keep coming back to.
          Switching workspace swaps this window's tabs in one move, and every change is saved as you go.
        </p>
        <form class="name" @submit.prevent="saveWindow(firstName)">
          <label for="first-name" class="sr">Workspace name</label>
          <input id="first-name" v-model="firstName" class="field" placeholder="Name this window, e.g. Client site" autofocus />
          <button class="btn primary" type="submit">
            {{ loose ? `Save ${loose} tab${loose > 1 ? 's' : ''}` : 'Create' }} <ArrowRight />
          </button>
        </form>
        <button class="btn ghost" @click="store.settingsOpen = true"><Upload /> Import a backup from YATM v1 or v2</button>
      </div>
    </main>

    <template v-else>
      <Rack v-if="!narrow || !showDetail || !selected" class="rack-pane" :expandable="surface === 'sidepanel'" @select="select" @expand="openDashboard" />
      <main v-if="(!narrow || showDetail) && selected" class="main">
        <div v-if="!boundId && loose" class="unbound" role="status">
          <span>This window's <b class="num">{{ loose }}</b> tabs aren't in a workspace yet.</span>
          <button class="btn" @click="saveWindow()">Save as workspace</button>
        </div>
        <WorkspaceView :key="selected.id" :ws="selected" :narrow="narrow" @back="showDetail = false" />
      </main>
      <main v-else-if="!narrow" class="main idle">
        <p>Pick a workspace on the left.</p>
      </main>
    </template>

    <Palette :actions="actions" @select="select" />
    <Settings />

    <ol class="toasts" aria-live="polite">
      <li v-for="t in toasts" :key="t.id" :class="t.tone" :role="t.tone === 'error' ? 'alert' : 'status'">
        <span>{{ t.text }}</span>
        <button v-if="t.action" class="toast-act" @click="t.action.run(); dismiss(t.id)">{{ t.action.label }}</button>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.app { height: 100%; display: grid; grid-template-columns: 272px minmax(0, 1fr); }
.app.narrow { grid-template-columns: minmax(0, 1fr); }
.main { min-width: 0; min-height: 0; display: flex; flex-direction: column; background: var(--ground); }
.main > :last-child { flex: 1; min-height: 0; }
.idle { display: grid; place-items: center; color: var(--text-3); }

.unbound {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 8px 12px 8px 24px;
  background: color-mix(in oklab, var(--plate) 12%, var(--ground));
  border-bottom: 1px solid color-mix(in oklab, var(--plate) 35%, var(--rule));
  font-size: 12.5px;
}
.unbound b { color: var(--text); font-size: 12.5px; }
.unbound .btn { height: 26px; }
.narrow .unbound { padding-left: 12px; }


.welcome { grid-column: 1 / -1; display: grid; place-items: center; padding: 24px; }
.welcome-box { max-width: 460px; display: flex; flex-direction: column; align-items: flex-start; gap: 16px; }
.welcome .plate {
  width: 44px; height: 44px; display: grid; place-items: center;
  background: var(--plate); color: var(--plate-ink); border-radius: 7px;
  font: 800 24px/1 var(--mono); box-shadow: inset 0 -4px 0 rgb(0 0 0 / 0.18);
  animation: stamp 420ms var(--ease) both;
}
@keyframes stamp { from { transform: translateY(-10px) rotate(-6deg); opacity: 0; } }
.welcome h1 { margin: 6px 0 0; font-size: clamp(24px, 4vw, 32px); font-weight: 680; letter-spacing: -0.025em; line-height: 1.1; text-wrap: balance; }
.welcome p { margin: 0; color: var(--text-2); line-height: 1.55; max-width: 56ch; }
.name { display: flex; gap: 8px; width: 100%; margin-top: 4px; }
.name .field { height: 38px; font-size: 14px; }
.name .btn { height: 38px; padding: 0 14px; }

.toasts {
  position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%);
  margin: 0; padding: 0; list-style: none;
  display: flex; flex-direction: column; gap: 6px; align-items: center;
  z-index: 10; width: max-content; max-width: calc(100vw - 24px);
}
.toasts li {
  display: flex; align-items: center; gap: 14px;
  padding: 9px 10px 9px 14px;
  background: var(--text); color: var(--ground);
  border-radius: var(--r); box-shadow: var(--shadow-lg);
  font-size: 12.5px; font-weight: 500;
  animation: toast 240ms var(--ease);
}
.toasts li.error { background: var(--danger); color: #1b0b05; }
.toast-act { font-weight: 650; color: inherit; padding: 3px 8px; border-radius: var(--r-sm); background: rgb(127 127 127 / 0.2); }
.toast-act:hover { background: rgb(127 127 127 / 0.32); }
@keyframes toast { from { opacity: 0; transform: translateY(8px); } }
</style>
