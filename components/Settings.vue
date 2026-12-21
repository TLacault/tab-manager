<script setup lang="ts">
import { ref, watch } from 'vue';
import { browser } from 'wxt/browser';
import { Download, History, Upload, X } from '@lucide/vue';
import { isFirefox, store } from '@/composables/store';
import { attempt, toast } from '@/composables/toast';
import { call } from '@/utils/rpc';
import { SNAPSHOTS_KEY, STATE_KEY } from '@/utils/state';
import type { Snapshot } from '@/utils/types';

const dlg = ref<HTMLDialogElement>();
const snapshots = ref<Snapshot[]>([]);
const shortcuts = ref<{ name?: string; description?: string; shortcut?: string }[]>([]);
const fileInput = ref<HTMLInputElement>();

watch(() => store.settingsOpen, async (open) => {
  if (!open) return dlg.value?.open && dlg.value.close();
  const data = await browser.storage.local.get(SNAPSHOTS_KEY);
  snapshots.value = ((data[SNAPSHOTS_KEY] as Snapshot[]) ?? []).slice().reverse();
  shortcuts.value = await browser.commands.getAll();
  dlg.value?.showModal();
});


async function exportData() {
  const data = await browser.storage.local.get(STATE_KEY);
  const blob = new Blob([JSON.stringify({ app: 'yatm', version: 2, exportedAt: new Date().toISOString(), state: data[STATE_KEY] }, null, 2)], { type: 'application/json' });
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(blob),
    download: `yatm-backup-${new Date().toISOString().slice(0, 10)}.json`,
  });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function importData(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  (e.target as HTMLInputElement).value = '';
  if (!file) return;
  let raw: unknown;
  try {
    raw = JSON.parse(await file.text());
  } catch {
    return toast('That file is not valid JSON. Pick a YATM backup (.json).', { tone: 'error' });
  }
  const n = await attempt(() => call<number>('importData', raw));
  if (n !== undefined) {
    toast(`Imported ${n} workspaces. Your previous data is kept as a snapshot.`);
    store.settingsOpen = false;
  }
}

async function restore(s: Snapshot) {
  await attempt(() => call('restoreSnapshot', s.at));
  toast(`Restored the ${fmt(s.at)} snapshot. The state before it is saved too.`);
  store.settingsOpen = false;
}

const fmt = (t: number) => new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const openShortcuts = () => browser.tabs.create({ url: 'chrome://extensions/shortcuts' });
const label = (c: { name?: string; description?: string }) =>
  c.description || (c.name?.startsWith('_execute') ? (isFirefox ? 'Toggle the sidebar' : 'Open the side panel') : c.name);
</script>

<template>
  <dialog ref="dlg" class="settings" aria-labelledby="settings-title" @close="store.settingsOpen = false" @click.self="store.settingsOpen = false">
    <div class="box glass">
      <header>
        <h2 id="settings-title" class="display">Settings</h2>
        <button class="icon-btn" aria-label="Close" @click="store.settingsOpen = false"><X /></button>
      </header>

      <section>
        <h3 class="mono">keyboard</h3>
        <dl class="keys">
          <template v-for="c in shortcuts" :key="c.name">
            <dt>{{ label(c) }}</dt>
            <dd><kbd v-if="c.shortcut">{{ c.shortcut }}</kbd><span v-else class="unset">Not set</span></dd>
          </template>
          <dt>Search everything</dt><dd><kbd>Ctrl K</kbd> or <kbd>/</kbd></dd>
          <dt>New workspace</dt><dd><kbd>N</kbd></dd>
          <dt>Switch to selected workspace</dt><dd><kbd>Ctrl ↵</kbd> or double-click</dd>
          <dt>Rename selected</dt><dd><kbd>F2</kbd></dd>
        </dl>
        <button v-if="!isFirefox" class="btn" @click="openShortcuts">Change browser shortcuts</button>
        <p v-else class="note">Change these in Add-ons and themes › gear menu › Manage Extension Shortcuts.</p>
      </section>

      <section>
        <h3 class="mono">your data</h3>
        <p class="note">Everything stays in this browser. YATM snapshots your workspaces every few hours and before any import or restore.</p>
        <div class="row">
          <button class="btn" @click="exportData"><Download /> Export backup</button>
          <button class="btn" @click="fileInput?.click()"><Upload /> Import backup</button>
          <input ref="fileInput" type="file" accept=".json,application/json" hidden @change="importData" />
        </div>
        <p class="note">Imports v1 and v2 backups. Importing replaces current data after snapshotting it.</p>
        <ul v-if="snapshots.length" class="snaps">
          <li v-for="s in snapshots" :key="s.at">
            <History />
            <span class="when">{{ fmt(s.at) }}</span>
            <span class="why">{{ s.reason }} · <span class="num">{{ s.state.workspaces.length }}</span> workspaces</span>
            <button class="btn ghost" @click="restore(s)">Restore</button>
          </li>
        </ul>
      </section>
    </div>
  </dialog>
</template>

<style scoped>
.settings {
  padding: 0; border: 0; background: none; color: var(--fg);
  width: min(600px, calc(100vw - 20px));
  max-height: calc(100vh - 40px);
  transition: opacity 250ms var(--ease), transform 450ms var(--ease), filter 300ms, display 450ms allow-discrete, overlay 450ms allow-discrete;
}
@starting-style { .settings[open] { opacity: 0; transform: translateY(12px) scale(0.97); filter: blur(8px); } }
.settings::backdrop { background: rgb(3 5 10 / 0.5); -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px); transition: opacity var(--med), display var(--med) allow-discrete, overlay var(--med) allow-discrete; }
@starting-style { .settings[open]::backdrop { opacity: 0; } }
.box { border-radius: 28px; padding: 8px 28px 28px; max-height: calc(100vh - 40px); overflow-y: auto; }
header { display: flex; align-items: center; justify-content: space-between; height: 72px; }
h2 { margin: 0; font-size: 28px; }
section { padding: 20px 0 4px; }
section + section { border-top: 1px solid rgb(255 255 255 / 0.1); margin-top: 18px; }
h3 { margin: 0 0 14px; color: var(--accent); font-weight: 400; }
.note { color: var(--fg-2); margin: 10px 0; font-size: 13.5px; max-width: 60ch; }
.row { display: flex; gap: 10px; flex-wrap: wrap; }

.keys { display: grid; grid-template-columns: 1fr auto; gap: 10px 16px; margin: 0 0 16px; font-size: 13.5px; }
.keys dt { color: var(--text-2); }
.keys dd { margin: 0; text-align: right; color: var(--fg-2); }
.unset { font: 12px var(--mono); }

.snaps { list-style: none; margin: 14px 0 0; padding: 6px; border: 1px solid var(--line); border-radius: 20px; max-height: 210px; overflow-y: auto; background: rgb(0 0 0 / 0.2); }
.snaps li { display: flex; align-items: center; gap: 12px; height: 40px; padding: 0 4px 0 12px; border-radius: 999px; font-size: 13px; transition: background var(--fast); }
.snaps li:hover { background: rgb(255 255 255 / 0.06); }
.snaps svg { width: 14px; height: 14px; color: var(--accent); flex: none; }
.when { font: 12px var(--mono); color: var(--fg); }
.why { flex: 1; color: var(--fg-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.snaps .btn { height: 30px; padding: 0 14px; opacity: 0; transition: opacity var(--fast); }
.snaps li:hover .btn, .snaps .btn:focus-visible { opacity: 1; }
</style>
