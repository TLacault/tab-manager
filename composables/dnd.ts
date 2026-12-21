import { ref } from 'vue';

export const MIME = 'application/x-yatm';

export type Drag =
  | { kind: 'tab'; tabId: number; url: string; title: string; icon?: string }
  | { kind: 'link'; wsId: string; collId: string | null; linkId: string; url: string; title: string; icon?: string }
  | { kind: 'workspace'; wsId: string };

/** The drag in progress. DataTransfer is unreadable during dragover, so we keep our own copy. */
export const dragging = ref<Drag | null>(null);

export function startDrag(e: DragEvent, d: Drag) {
  dragging.value = d;
  e.dataTransfer!.effectAllowed = 'copyMove';
  e.dataTransfer!.setData(MIME, JSON.stringify(d));
  if ('url' in d) {
    e.dataTransfer!.setData('text/uri-list', d.url);
    e.dataTransfer!.setData('text/plain', d.url);
  }
}
export const endDrag = () => { dragging.value = null; };

/** Our own payload, or a link dragged in from a web page. */
export function readDrop(e: DragEvent): Drag | null {
  const raw = e.dataTransfer?.getData(MIME);
  if (raw) return JSON.parse(raw) as Drag;
  const url = e.dataTransfer?.getData('text/uri-list')?.split('\n').find((l) => l && !l.startsWith('#'));
  if (url && /^https?:/.test(url)) return { kind: 'link', wsId: '', collId: null, linkId: '', url, title: url };
  return null;
}

export const acceptsLinks = (e: DragEvent) =>
  (dragging.value && dragging.value.kind !== 'workspace') ||
  (!dragging.value && e.dataTransfer?.types.includes('text/uri-list'));
