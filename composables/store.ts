import { computed, nextTick, reactive } from 'vue';
import { browser, type Browser } from 'wxt/browser';
import { BINDINGS_KEY, STATE_KEY, emptyState, isSyncable } from '@/utils/state';
import type { Bindings, State, Workspace } from '@/utils/types';

export type Tab = Browser.tabs.Tab;

export const OWN = browser.runtime.getURL('/');
export const isFirefox = import.meta.env.FIREFOX;

export const store = reactive({
  ready: false,
  state: emptyState() as State,
  bindings: {} as Bindings,
  windowId: -1,
  /** Live tabs of this window, in strip order. */
  liveTabs: [] as Tab[],
  /** Workspace shown in the main area. */
  selectedId: null as string | null,
  /** Id of the workspace or folder whose name is being edited. */
  renaming: null as string | null,
  paletteOpen: false,
  settingsOpen: false,
});

export const boundId = computed(() => store.bindings[store.windowId] ?? null);
export const bound = computed(() => store.state.workspaces.find((w) => w.id === boundId.value) ?? null);
export const selected = computed<Workspace | null>(
  () => store.state.workspaces.find((w) => w.id === store.selectedId) ?? null,
);
/** Window id a workspace is open in, if any. */
export const windowOf = (id: string) => {
  const hit = Object.entries(store.bindings).find(([, wsId]) => wsId === id);
  return hit ? Number(hit[0]) : null;
};

let tabTimer: ReturnType<typeof setTimeout> | undefined;
async function refreshTabs() {
  const tabs = await browser.tabs.query({ windowId: store.windowId });
  store.liveTabs = tabs.filter((t) => !t.pinned && isSyncable(t.url, OWN));
}
const queueTabs = () => {
  clearTimeout(tabTimer);
  tabTimer = setTimeout(refreshTabs, 120);
};

export async function initStore() {
  const win = await browser.windows.getCurrent();
  store.windowId = win.id ?? -1;
  const [local, session] = await Promise.all([
    browser.storage.local.get(STATE_KEY),
    browser.storage.session.get(BINDINGS_KEY),
  ]);
  store.state = (local[STATE_KEY] as State) ?? emptyState();
  store.bindings = (session[BINDINGS_KEY] as Bindings) ?? {};
  store.selectedId = boundId.value ?? store.state.workspaces[0]?.id ?? null;
  await refreshTabs();

  browser.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[STATE_KEY]) {
      store.state = (changes[STATE_KEY].newValue as State) ?? emptyState();
      if (store.selectedId && !selected.value) store.selectedId = boundId.value;
    }
    if (area === 'session' && changes[BINDINGS_KEY]) {
      const before = boundId.value;
      store.bindings = (changes[BINDINGS_KEY].newValue as Bindings) ?? {};
      // Follow this window when it switches workspace.
      if (boundId.value && boundId.value !== before) store.selectedId = boundId.value;
    }
  });
  for (const ev of ['onCreated', 'onRemoved', 'onUpdated', 'onMoved', 'onAttached', 'onDetached', 'onActivated'] as const) {
    (browser.tabs[ev] as { addListener(fn: () => void): void }).addListener(queueTabs);
  }
  store.ready = true;
}

/** Chrome serves cached favicons to extensions; Firefox gets the stored icon. */
export function faviconFor(url: string, stored?: string): string | undefined {
  if (!isFirefox && /^https?:/.test(url)) {
    return `${OWN}_favicon/?pageUrl=${encodeURIComponent(url)}&size=32`;
  }
  return stored;
}

/** Animate a UI state change with a view transition where the browser has one. */
export function transition(change: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => Promise<void>) => unknown };
  if (!doc.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return change();
  doc.startViewTransition(async () => { change(); await nextTick(); });
}
