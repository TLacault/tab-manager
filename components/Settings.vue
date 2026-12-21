<script setup lang="ts">
import { ref, watch } from 'vue';
import { browser } from 'wxt/browser';
import { Download, History, Upload, X } from '@lucide/vue';
import { isFirefox, store } from '@/composables/store';
import { attempt, toast } from '@/composables/toast';
import { call } from '@/utils/rpc';
import { SNAPSHOTS_KEY, STATE_KEY } from '@/utils/state';
import type { Snapshot, Theme } from '@/utils/types';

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

const themes: { id: Theme; label: string }[] = [
  { id: 'system', label: 'System' },
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
];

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
    <div class="box">
      <header>
        <h2 id="settings-title">Settings</h2>
        <button class="icon-btn" aria-label="Close" @click="store.settingsOpen = false"><X /></button>
      </header>

      <section>
        <h3>Appearance</h3>
        <div class="seg" role="radiogroup" aria-label="Theme">
          <button v-for="t in themes" :key="t.id" role="radio" :aria-checked="store.state.theme === t.id" @click="call('setTheme', t.id)">{{ t.label }}</button>
        </div>
      </section>

      <section>
        <h3>Keyboard</h3>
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
        <h3>Your data</h3>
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
  padding: 0; border: 0; background: none; color: var(--text);
  width: min(560px, calc(100vw - 20px));
  max-height: calc(100vh - 40px);
  transition: opacity var(--fast) var(--ease), transform var(--med) var(--ease), display var(--med) allow-discrete, overlay var(--med) allow-discrete;
}
@starting-style { .settings[open] { opacity: 0; transform: translateY(8px) scale(0.98); } }
.settings::backdrop { background: rgb(0 0 0 / 0.45); transition: opacity var(--med), display var(--med) allow-discrete, overlay var(--med) allow-discrete; }
@starting-style { .settings[open]::backdrop { opacity: 0; } }
.box { background: var(--surface); border-radius: 12px; box-shadow: var(--shadow-pop); padding: 4px 20px 20px; }
header { display: flex; align-items: center; justify-content: space-between; height: 52px; margin: 0 -20px; padding: 0 12px 0 20px; border-bottom: 1px solid var(--border); }
h2 { margin: 0; font-size: 14px; font-weight: 600; }
section { padding: 18px 0 2px; }
section + section { border-top: 1px solid var(--border); margin-top: 16px; }
h3 { margin: 0 0 10px; font-size: 12.5px; font-weight: 600; color: var(--text); }
.note { color: var(--text-3); margin: 8px 0; font-size: 12.5px; max-width: 60ch; }
.row { display: flex; gap: 8px; flex-wrap: wrap; }

.seg { position: relative; display: inline-flex; padding: 2px; gap: 2px; background: var(--panel); border: 1px solid var(--border); border-radius: 8px; }
.seg button { height: 26px; padding: 0 14px; border-radius: 6px; color: var(--text-2); font-weight: 500; font-size: 12.5px; transition: background var(--fast), color var(--fast), box-shadow var(--fast); }
.seg button:hover { color: var(--text); }
.seg button[aria-checked='true'] { background: var(--surface-2); color: var(--text); box-shadow: 0 0 0 1px var(--border-2), 0 1px 2px rgb(0 0 0 / 0.2); }

.keys { display: grid; grid-template-columns: 1fr auto; gap: 8px 16px; margin: 0 0 14px; font-size: 12.5px; }
.keys dt { color: var(--text-2); }
.keys dd { margin: 0; text-align: right; color: var(--text-3); }
.unset { font-style: italic; }

.snaps { list-style: none; margin: 12px 0 0; padding: 4px; border: 1px solid var(--border); border-radius: var(--r-lg); max-height: 196px; overflow-y: auto; }
.snaps li { display: flex; align-items: center; gap: 10px; height: 34px; padding: 0 4px 0 8px; border-radius: var(--r); font-size: 12.5px; transition: background var(--fast); }
.snaps li:hover { background: var(--hover); }
.snaps svg { width: 14px; height: 14px; color: var(--text-3); flex: none; }
.when { font-variant-numeric: tabular-nums; }
.why { flex: 1; color: var(--text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.snaps .btn { height: 24px; opacity: 0; transition: opacity var(--fast); }
.snaps li:hover .btn, .snaps .btn:focus-visible { opacity: 1; }
</style>
