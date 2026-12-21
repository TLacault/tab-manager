import type { Link, State, Workspace } from './types';

export const STATE_KEY = 'yatm';
export const SNAPSHOTS_KEY = 'yatm.snapshots';
export const BINDINGS_KEY = 'bindings';

export const uid = () => crypto.randomUUID().slice(0, 8);

export const emptyState = (): State => ({
  version: 2,
  workspaces: [],
  folders: [],
  favorites: [],
  recents: [],
  theme: 'system',
});

export function newWorkspace(name: string, color: number, tabs: Link[] = []): Workspace {
  return {
    id: uid(),
    name,
    color,
    folderId: null,
    tabs,
    collections: [{ id: uid(), name: 'Resources', links: [] }],
  };
}

/** Pages we never treat as a workspace's tabs. */
export function isSyncable(url: string | undefined, ownOrigin: string): boolean {
  if (!url) return false;
  if (url.startsWith(ownOrigin)) return false;
  return !/^(chrome|edge|brave|about):\/\/(newtab|new-tab-page|startpageshared)\/?$/.test(url)
    && url !== 'about:newtab' && url !== 'about:home' && url !== 'about:blank';
}

/** Keep small icons only: big data: URIs would bloat storage. */
export function keepIcon(icon: string | undefined): string | undefined {
  if (!icon) return undefined;
  if (icon.startsWith('http')) return icon;
  if (icon.startsWith('data:') && icon.length < 4000) return icon;
  return undefined;
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
