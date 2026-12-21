import { browser, type Browser } from 'wxt/browser';
import { fromV1, parseImport } from '@/utils/migrate';
import { BINDINGS_KEY, SNAPSHOTS_KEY, STATE_KEY, emptyState, isSyncable, keepIcon, newWorkspace, uid } from '@/utils/state';
import type { Bindings, Link, Snapshot, State, Workspace } from '@/utils/types';
import type { Op, OpArgs } from '@/utils/rpc';

type Tab = Browser.tabs.Tab;

const OWN = browser.runtime.getURL('/');
const isFirefox = import.meta.env.FIREFOX;
const SNAPSHOT_EVERY = 6 * 3600_000;
const KEEP_SNAPSHOTS = 12;

export default defineBackground(() => {
  // ---------- storage ----------
  async function load(): Promise<State> {
    const data = await browser.storage.local.get(STATE_KEY);
    return (data[STATE_KEY] as State) ?? emptyState();
  }

  async function snapshot(state: State, reason: string) {
    const data = await browser.storage.local.get(SNAPSHOTS_KEY);
    const list = ((data[SNAPSHOTS_KEY] as Snapshot[]) ?? []).concat({ at: Date.now(), reason, state });
    await browser.storage.local.set({ [SNAPSHOTS_KEY]: list.slice(-KEEP_SNAPSHOTS) });
  }

  async function autoSnapshot(state: State) {
    const data = await browser.storage.local.get(SNAPSHOTS_KEY);
    const list = (data[SNAPSHOTS_KEY] as Snapshot[]) ?? [];
    const last = list.at(-1)?.at ?? 0;
    if (Date.now() - last > SNAPSHOT_EVERY && state.workspaces.length) await snapshot(state, 'Automatic');
  }

  // One writer, one queue: every change to state goes through here.
  let queue: Promise<unknown> = Promise.resolve();
  function mutate<T>(fn: (s: State) => T | Promise<T>, undoLabel?: string): Promise<T> {
    const run = queue.then(async () => {
      const s = await load();
      if (undoLabel) {
        await browser.storage.session.set({ undo: { label: undoLabel, state: structuredClone(s) } });
      }
      const result = await fn(s);
      await browser.storage.local.set({ [STATE_KEY]: s });
      autoSnapshot(s);
      return result;
    });
    queue = run.catch((e) => console.error('[yatm]', e));
    return run;
  }

  async function bindings(): Promise<Bindings> {
    return ((await browser.storage.session.get(BINDINGS_KEY))[BINDINGS_KEY] as Bindings) ?? {};
  }
  async function setBinding(windowId: number, wsId: string | null) {
    const b = await bindings();
    for (const [w, id] of Object.entries(b)) if (id === wsId) delete b[w]; // a workspace lives in one window
    if (wsId) b[windowId] = wsId;
    else delete b[windowId];
    await browser.storage.session.set({ [BINDINGS_KEY]: b });
  }

  const ws = (s: State, id: string) => {
    const w = s.workspaces.find((x) => x.id === id);
    if (!w) throw new Error('That workspace no longer exists.');
    return w;
  };
  /** A tab still loading only has pendingUrl (Chrome). */
  const urlOf = (t: Tab) => t.url || t.pendingUrl || '';
  const toLink = (t: Tab): Link => ({ id: uid(), url: urlOf(t), title: t.title || urlOf(t), icon: keepIcon(t.favIconUrl) });
  const syncable = (tabs: Tab[]) => tabs.filter((t) => !t.pinned && isSyncable(urlOf(t), OWN));

  // ---------- live sync: bound window -> workspace.tabs ----------
  const switching = new Set<number>();
  const timers = new Map<number, ReturnType<typeof setTimeout>>();

  async function syncWindow(windowId: number) {
    if (switching.has(windowId)) return;
    const wsId = (await bindings())[windowId];
    if (!wsId) return;
    const all = await browser.tabs.query({ windowId });
    // A tab with no URL yet would be dropped from the workspace: wait until it has one.
    if (all.some((t) => !urlOf(t))) return scheduleSync(windowId);
    const tabs = syncable(all);
    await mutate((s) => {
      const w = s.workspaces.find((x) => x.id === wsId);
      if (!w) return;
      const prev = new Map(w.tabs.map((l) => [l.url, l]));
      w.tabs = tabs.map((t) => ({ ...toLink(t), id: prev.get(urlOf(t))?.id ?? uid() }));
    });
  }
  function scheduleSync(windowId: number | undefined) {
    if (windowId == null || windowId < 0) return;
    clearTimeout(timers.get(windowId));
    timers.set(windowId, setTimeout(() => syncWindow(windowId), 350));
  }

  browser.tabs.onCreated.addListener((t) => scheduleSync(t.windowId));
  browser.tabs.onUpdated.addListener((_id, info, t) => {
    if (info.url || info.title || info.pinned !== undefined || info.status === 'complete') scheduleSync(t.windowId);
  });
  browser.tabs.onMoved.addListener((_id, info) => scheduleSync(info.windowId));
  browser.tabs.onAttached.addListener((_id, info) => scheduleSync(info.newWindowId));
  browser.tabs.onDetached.addListener((_id, info) => scheduleSync(info.oldWindowId));
  browser.tabs.onRemoved.addListener((_id, info) => {
    // Closing the window must not empty the workspace.
    if (!info.isWindowClosing) scheduleSync(info.windowId);
  });
  browser.windows.onRemoved.addListener((windowId) => setBinding(windowId, null));

  browser.tabs.onActivated.addListener(async ({ tabId, windowId }) => {
    const wsId = (await bindings())[windowId];
    if (!wsId) return;
    const tab = await browser.tabs.get(tabId).catch(() => null);
    if (!tab || !isSyncable(tab.url, OWN)) return;
    mutate((s) => {
      s.recents = [
        { url: tab.url!, title: tab.title || tab.url!, icon: keepIcon(tab.favIconUrl), workspaceId: wsId, at: Date.now() },
        ...s.recents.filter((r) => r.url !== tab.url),
      ].slice(0, 30);
    });
  });

  // After a browser restart window ids change: re-bind windows by what they hold.
  async function rebind() {
    const s = await load();
    const b = await bindings();
    const taken = new Set(Object.values(b));
    for (const win of await browser.windows.getAll({ populate: true, windowTypes: ['normal'] })) {
      if (win.id == null || b[win.id]) continue;
      const urls = new Set(syncable(win.tabs ?? []).map(urlOf));
      if (!urls.size) continue;
      let best: Workspace | null = null, bestScore = 0;
      for (const w of s.workspaces) {
        if (taken.has(w.id) || !w.tabs.length) continue;
        const hits = w.tabs.filter((l) => urls.has(l.url)).length;
        const sc = hits / Math.max(urls.size, w.tabs.length);
        if (sc > bestScore) [best, bestScore] = [w, sc];
      }
      if (best && bestScore >= 0.5) {
        await setBinding(win.id, best.id);
        taken.add(best.id);
      }
    }
  }

  // ---------- switching ----------
  async function openTabs(windowId: number, links: Link[]) {
    if (!links.length) {
      await browser.tabs.create({ windowId, active: true });
      return;
    }
    for (const [i, l] of links.entries()) {
      const active = i === 0;
      const opts: Parameters<typeof browser.tabs.create>[0] = { windowId, url: l.url, active };
      // Background tabs open unloaded: switching a 40-tab workspace costs nothing.
      if (isFirefox && !active && /^https?:/.test(l.url)) Object.assign(opts, { discarded: true, title: l.title });
      const t = await browser.tabs.create(opts).catch(() => null);
      if (!isFirefox && t?.id && !active) discardOnceCommitted(t.id);
    }
  }

  /** Chrome forgets the URL of a tab discarded before navigation commits, so wait for it. */
  function discardOnceCommitted(tabId: number) {
    const listener = (id: number, info: { url?: string; status?: string }, tab: Tab) => {
      if (id !== tabId || !tab.url || tab.url === 'about:blank') return;
      browser.tabs.onUpdated.removeListener(listener);
      clearTimeout(timer);
      if (!tab.active) browser.tabs.discard(tabId).catch(() => {});
    };
    const timer = setTimeout(() => browser.tabs.onUpdated.removeListener(listener), 15_000);
    browser.tabs.onUpdated.addListener(listener);
  }

  async function switchTo(windowId: number, targetId: string) {
    const b = await bindings();
    const elsewhere = Object.entries(b).find(([w, id]) => id === targetId && Number(w) !== windowId);
    if (elsewhere) {
      await browser.windows.update(Number(elsewhere[0]), { focused: true });
      return { focused: true };
    }
    if (b[windowId] === targetId) return { same: true };

    switching.add(windowId);
    try {
      const all = await browser.tabs.query({ windowId });
      const current = syncable(all);
      // Everything goes except pinned tabs and our own pages (blank new tabs included).
      const leaving = all.filter((t) => !t.pinned && !t.url?.startsWith(OWN));
      let rescued: string | null = null;
      await mutate((s) => {
        const from = b[windowId] && s.workspaces.find((w) => w.id === b[windowId]);
        if (from) from.tabs = current.map(toLink);
        else if (current.length) {
          // Unsaved tabs are never thrown away: they become a workspace.
          const date = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
          const w = newWorkspace(`Unsorted · ${date}`, s.workspaces.length % 8, current.map(toLink));
          s.workspaces.unshift(w);
          rescued = w.name;
        }
        ws(s, targetId).openedAt = Date.now();
      });
      const target = ws(await load(), targetId);
      await openTabs(windowId, target.tabs);
      const ids = leaving.map((t) => t.id!).filter(Boolean);
      if (ids.length) await browser.tabs.remove(ids);
      await setBinding(windowId, targetId);
      return { rescued };
    } finally {
      switching.delete(windowId);
      scheduleSync(windowId);
    }
  }

  async function openInNewWindow(id: string) {
    const b = await bindings();
    const existing = Object.entries(b).find(([, wsId]) => wsId === id);
    if (existing) return browser.windows.update(Number(existing[0]), { focused: true });
    const w = ws(await load(), id);
    const win = await browser.windows.create({ focused: true });
    if (win?.id == null) return;
    switching.add(win.id);
    const blank = win.tabs?.map((t) => t.id!).filter(Boolean) ?? [];
    try {
      await openTabs(win.id, w.tabs);
      if (w.tabs.length && blank.length) await browser.tabs.remove(blank);
      await setBinding(win.id, id);
      await mutate((s) => { ws(s, id).openedAt = Date.now(); });
    } finally {
      switching.delete(win.id);
    }
  }

  async function openUrl(url: string, windowId?: number) {
    const hit = (await browser.tabs.query({})).find((t) => t.url === url);
    if (hit?.id) {
      await browser.tabs.update(hit.id, { active: true });
      await browser.windows.update(hit.windowId!, { focused: true });
    } else {
      await browser.tabs.create({ url, windowId, active: true });
    }
  }

  // ---------- operations the UI can call ----------
  const findLink = (s: State, wsId: string, collId: string | null, linkId: string) => {
    const w = ws(s, wsId);
    const list = collId ? w.collections.find((c) => c.id === collId)?.links : w.tabs;
    const i = list?.findIndex((l) => l.id === linkId) ?? -1;
    return { list, i };
  };

  const ops = {
    async createWorkspace(name: string, folderId: string | null, windowId?: number, adoptTabs?: boolean) {
      const tabs = adoptTabs && windowId != null ? syncable(await browser.tabs.query({ windowId })).map(toLink) : [];
      const id = await mutate((s) => {
        const w = newWorkspace(name, s.workspaces.length % 8, tabs);
        w.folderId = folderId;
        if (adoptTabs) w.openedAt = Date.now();
        s.workspaces.push(w);
        return w.id;
      });
      if (adoptTabs && windowId != null) await setBinding(windowId, id);
      return id;
    },
    updateWorkspace: (id: string, patch: Partial<Pick<Workspace, 'name' | 'color' | 'folderId'>>) =>
      mutate((s) => { Object.assign(ws(s, id), patch); }),
    async deleteWorkspace(id: string) {
      const name = await mutate((s) => {
        const w = ws(s, id);
        s.workspaces = s.workspaces.filter((x) => x.id !== id);
        return w.name;
      }, 'Workspace deleted');
      const b = await bindings();
      for (const [w, wsId] of Object.entries(b)) if (wsId === id) await setBinding(Number(w), null);
      return name;
    },
    moveWorkspace: (id: string, folderId: string | null, beforeId: string | null) =>
      mutate((s) => {
        const w = ws(s, id);
        s.workspaces = s.workspaces.filter((x) => x.id !== id);
        w.folderId = folderId;
        const at = beforeId ? s.workspaces.findIndex((x) => x.id === beforeId) : -1;
        s.workspaces.splice(at < 0 ? s.workspaces.length : at, 0, w);
      }),
    createFolder: (name: string) => mutate((s) => { const id = uid(); s.folders.push({ id, name }); return id; }),
    updateFolder: (id: string, patch: { name?: string; collapsed?: boolean }) =>
      mutate((s) => { Object.assign(s.folders.find((f) => f.id === id) ?? {}, patch); }),
    deleteFolder: (id: string) =>
      mutate((s) => {
        s.folders = s.folders.filter((f) => f.id !== id);
        for (const w of s.workspaces) if (w.folderId === id) w.folderId = null;
      }, 'Folder deleted'),

    switchTo,
    openInNewWindow,
    openUrl,
    async openCollection(wsId: string, collId: string, windowId: number) {
      const c = ws(await load(), wsId).collections.find((x) => x.id === collId);
      for (const l of c?.links ?? []) await browser.tabs.create({ url: l.url, windowId, active: false });
    },
    unbind: (windowId: number) => setBinding(windowId, null),

    addCollection: (wsId: string, name: string) =>
      mutate((s) => { const id = uid(); ws(s, wsId).collections.push({ id, name, links: [] }); return id; }),
    updateCollection: (wsId: string, collId: string, patch: { name?: string; collapsed?: boolean }) =>
      mutate((s) => { Object.assign(ws(s, wsId).collections.find((c) => c.id === collId) ?? {}, patch); }),
    deleteCollection: (wsId: string, collId: string) =>
      mutate((s) => { const w = ws(s, wsId); w.collections = w.collections.filter((c) => c.id !== collId); }, 'Collection deleted'),

    /** Save a link into a collection (or the workspace's first one). Duplicates are moved, not repeated. */
    saveLink: (wsId: string, collId: string | null, link: Omit<Link, 'id'>, beforeId?: string | null) =>
      mutate((s) => {
        const w = ws(s, wsId);
        if (!w.collections.length) w.collections.push({ id: uid(), name: 'Resources', links: [] });
        const c = (w.collections.find((x) => x.id === collId) ?? w.collections[0])!;
        c.links = c.links.filter((l) => l.url !== link.url);
        const at = beforeId ? c.links.findIndex((l) => l.id === beforeId) : -1;
        c.links.splice(at < 0 ? c.links.length : at, 0, { ...link, icon: keepIcon(link.icon), id: uid() });
        return c.name;
      }),
    moveLink: (from: { wsId: string; collId: string | null; linkId: string }, to: { wsId: string; collId: string | null; beforeId?: string | null }) =>
      mutate((s) => {
        const src = findLink(s, from.wsId, from.collId, from.linkId);
        if (!src.list || src.i < 0) return;
        const link = src.list.splice(src.i, 1)[0]!;
        const w = ws(s, to.wsId);
        const dest = to.collId ? w.collections.find((c) => c.id === to.collId)?.links : w.tabs;
        if (!dest) return;
        const at = to.beforeId ? dest.findIndex((l) => l.id === to.beforeId) : -1;
        dest.splice(at < 0 ? dest.length : at, 0, link);
      }),
    removeLink: (wsId: string, collId: string | null, linkId: string) =>
      mutate((s) => {
        const { list, i } = findLink(s, wsId, collId, linkId);
        if (list && i >= 0) list.splice(i, 1);
      }, 'Link removed'),
    /** Move a live tab to another workspace: saved there, closed here. */
    async sendTab(tabId: number, wsId: string) {
      const tab = await browser.tabs.get(tabId);
      const b = await bindings();
      const targetWin = Object.entries(b).find(([, id]) => id === wsId)?.[0];
      if (targetWin) {
        await browser.tabs.move(tabId, { windowId: Number(targetWin), index: -1 });
        return;
      }
      await mutate((s) => { ws(s, wsId).tabs.push(toLink(tab)); });
      await browser.tabs.remove(tabId);
    },

    toggleFavorite: (url: string) =>
      mutate((s) => {
        s.favorites = s.favorites.includes(url) ? s.favorites.filter((u) => u !== url) : [url, ...s.favorites];
      }),
    setTheme: (theme: State['theme']) => mutate((s) => { s.theme = theme; }),

    async undo() {
      const { undo } = (await browser.storage.session.get('undo')) as { undo?: { state: State } };
      if (!undo) return false;
      await mutate((s) => { Object.assign(s, undo.state); });
      await browser.storage.session.remove('undo');
      return true;
    },
    async importData(raw: unknown) {
      const next = parseImport(raw);
      const current = await load();
      if (current.workspaces.length) await snapshot(current, 'Before import');
      await mutate((s) => { Object.assign(s, next); });
      await browser.storage.session.set({ [BINDINGS_KEY]: {} });
      await rebind();
      return next.workspaces.length;
    },
    async restoreSnapshot(at: number) {
      const list = ((await browser.storage.local.get(SNAPSHOTS_KEY))[SNAPSHOTS_KEY] as Snapshot[]) ?? [];
      const snap = list.find((x) => x.at === at);
      if (!snap) throw new Error('That snapshot is gone.');
      await snapshot(await load(), 'Before restore');
      await mutate((s) => { Object.assign(s, snap.state); });
    },
  } satisfies Record<Op, (...args: any[]) => unknown>;

  browser.runtime.onMessage.addListener((msg: { op: Op; args: OpArgs }, _sender, respond) => {
    const fn = ops[msg?.op] as ((...a: unknown[]) => Promise<unknown>) | undefined;
    if (!fn) return false;
    Promise.resolve()
      .then(() => fn(...msg.args))
      .then((result) => respond({ ok: true, result }))
      .catch((e: Error) => respond({ ok: false, error: e?.message ?? String(e) }));
    return true;
  });

  // ---------- entry points: action, commands, context menu ----------
  if (isFirefox) {
    browser.action.onClicked.addListener(() => (browser as any).sidebarAction.toggle());
  } else {
    (browser as any).sidePanel?.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  }

  async function openDashboard() {
    const url = browser.runtime.getURL('/dashboard.html');
    const tab = (await browser.tabs.query({})).find((t) => t.url?.startsWith(url));
    if (tab?.id) {
      await browser.tabs.update(tab.id, { active: true });
      await browser.windows.update(tab.windowId!, { focused: true });
    } else await browser.tabs.create({ url, index: 0, pinned: false });
  }

  async function flash(text: string, color: string) {
    await browser.action.setBadgeBackgroundColor({ color });
    await browser.action.setBadgeText({ text });
    setTimeout(() => browser.action.setBadgeText({ text: '' }), 1600);
  }

  async function saveActiveTab(wsId?: string, linkUrl?: string, linkTitle?: string) {
    const [tab] = await browser.tabs.query({ active: true, lastFocusedWindow: true });
    const target = wsId ?? (tab?.windowId != null ? (await bindings())[tab.windowId] : undefined);
    if (!target) return flash('?', '#e8693f');
    const url = linkUrl ?? tab?.url;
    if (!url || !isSyncable(url, OWN)) return flash('!', '#e8693f');
    await ops.saveLink(target, null, { url, title: linkTitle || (linkUrl ? url : tab?.title) || url, icon: linkUrl ? undefined : tab?.favIconUrl });
    flash('✓', '#3fb6a8');
  }

  browser.commands.onCommand.addListener((cmd) => {
    if (cmd === 'open-dashboard') openDashboard();
    if (cmd === 'save-tab') saveActiveTab();
  });

  let menuTimer: ReturnType<typeof setTimeout> | undefined;
  async function buildMenus() {
    await browser.contextMenus.removeAll();
    const s = await load();
    const contexts = ['page', 'link'] as const;
    browser.contextMenus.create({ id: 'root', title: 'Save to workspace', contexts: [...contexts] });
    if (!s.workspaces.length) {
      browser.contextMenus.create({ id: 'none', parentId: 'root', title: 'No workspaces yet', enabled: false, contexts: [...contexts] });
    }
    const byRecent = [...s.workspaces].sort((a, b) => (b.openedAt ?? 0) - (a.openedAt ?? 0)).slice(0, 20);
    for (const w of byRecent) browser.contextMenus.create({ id: `ws:${w.id}`, parentId: 'root', title: w.name, contexts: [...contexts] });
    browser.contextMenus.create({ id: 'sep', parentId: 'root', type: 'separator', contexts: [...contexts] });
    browser.contextMenus.create({ id: 'dashboard', parentId: 'root', title: 'Open dashboard', contexts: [...contexts] });
  }
  browser.contextMenus.onClicked.addListener((info) => {
    const id = String(info.menuItemId);
    if (id === 'dashboard') openDashboard();
    if (id.startsWith('ws:')) saveActiveTab(id.slice(3), info.linkUrl, (info as { linkText?: string }).linkText);
  });
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[STATE_KEY]) {
      clearTimeout(menuTimer);
      menuTimer = setTimeout(buildMenus, 500);
    }
  });

  // ---------- lifecycle ----------
  browser.runtime.onInstalled.addListener(async ({ reason }) => {
    const data = await browser.storage.local.get(null);
    // Upgrading from v1: its keys live in the same storage. Convert once, keep the originals.
    if (!data[STATE_KEY] && data.workspaces) {
      const migrated = fromV1(data as never);
      await browser.storage.local.set({ [STATE_KEY]: migrated });
      await snapshot(migrated, 'Imported from v1');
    }
    await buildMenus();
    await rebind();
    if (reason === 'install') openDashboard();
  });
  browser.runtime.onStartup.addListener(async () => {
    await buildMenus();
    setTimeout(rebind, 1500); // let session restore finish
  });
});
