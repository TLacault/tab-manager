import { emptyState, uid } from './state';
import type { Link, State } from './types';

type V1Link = { title?: string; url?: string };
type V1Workspace = {
  name?: string;
  tabs?: V1Link[];
  resources?: V1Link[];
  resourceCategories?: Record<string, V1Link[]>;
  categoryStates?: Record<string, boolean>;
  folderId?: string | null;
};
type V1Data = {
  workspaces?: Record<string, V1Workspace>;
  folders?: Record<string, { name?: string; collapsed?: boolean }>;
  favoriteTabs?: (string | { url?: string })[];
};

const links = (list: V1Link[] = []): Link[] =>
  list.filter((l) => l?.url).map((l) => ({ id: uid(), url: l.url!, title: l.title || l.url! }));

/** v1 storage or v1 backup file -> v2 state. */
export function fromV1(data: V1Data): State {
  const state = emptyState();
  for (const [id, f] of Object.entries(data.folders ?? {})) {
    state.folders.push({ id, name: f.name || 'Folder', collapsed: !!f.collapsed });
  }
  const folderIds = new Set(state.folders.map((f) => f.id));
  Object.entries(data.workspaces ?? {}).forEach(([id, ws], i) => {
    const cats = ws.resourceCategories ?? { General: ws.resources ?? [] };
    state.workspaces.push({
      id,
      name: ws.name || 'Workspace',
      color: i % 8,
      folderId: ws.folderId && folderIds.has(ws.folderId) ? ws.folderId : null,
      tabs: links(ws.tabs),
      collections: Object.entries(cats).map(([name, list]) => ({
        id: uid(),
        name: name === 'General' ? 'Resources' : name,
        links: links(list),
        collapsed: !!ws.categoryStates?.[name],
      })),
    });
  });
  state.favorites = (data.favoriteTabs ?? [])
    .map((f) => (typeof f === 'string' ? f : f?.url))
    .filter((u): u is string => !!u);
  return state;
}

/** Accepts a v2 export, a v2 state, or anything v1 produced. */
export function parseImport(raw: unknown): State {
  const data = raw as Record<string, unknown>;
  if (!data || typeof data !== 'object') throw new Error('This file is not a YATM backup.');
  const v2 = (data.state ?? data) as State;
  if (v2.version === 2 && Array.isArray(v2.workspaces)) return { ...emptyState(), ...v2 };
  if (data.workspaces && typeof data.workspaces === 'object') return fromV1(data as V1Data);
  throw new Error('This file is not a YATM backup.');
}
