export interface Link {
  id: string;
  url: string;
  title: string;
  icon?: string;
}

export interface Collection {
  id: string;
  name: string;
  links: Link[];
  collapsed?: boolean;
}

export interface Workspace {
  id: string;
  name: string;
  color: number;
  folderId: string | null;
  /** Tabs saved for this workspace; mirrors the bound window live. */
  tabs: Link[];
  collections: Collection[];
  openedAt?: number;
}

export interface Folder {
  id: string;
  name: string;
  collapsed?: boolean;
}

export interface Recent {
  url: string;
  title: string;
  icon?: string;
  workspaceId: string;
  at: number;
}

export type Theme = 'system' | 'dark' | 'light';

export interface State {
  version: 2;
  workspaces: Workspace[];
  folders: Folder[];
  favorites: string[];
  recents: Recent[];
  theme: Theme;
}

export interface Snapshot {
  at: number;
  reason: string;
  state: State;
}

/** windowId -> workspaceId, lives in storage.session (gone on browser restart). */
export type Bindings = Record<string, string>;

export const COLORS = ['#e9c54a', '#e8693f', '#3fb6a8', '#6a95f0', '#a885ea', '#82c46e', '#e27fae', '#c9a77a'];
