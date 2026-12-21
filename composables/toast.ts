import { reactive } from 'vue';

export interface Toast { id: number; text: string; tone: 'info' | 'error'; action?: { label: string; run: () => void } }
export const toasts = reactive<Toast[]>([]);
let n = 0;

export function toast(text: string, opts: { tone?: Toast['tone']; action?: Toast['action']; ms?: number } = {}) {
  const t: Toast = { id: ++n, text, tone: opts.tone ?? 'info', action: opts.action };
  toasts.push(t);
  if (toasts.length > 3) toasts.shift();
  setTimeout(() => dismiss(t.id), opts.ms ?? (opts.action ? 6000 : 3200));
}
export const dismiss = (id: number) => {
  const i = toasts.findIndex((t) => t.id === id);
  if (i >= 0) toasts.splice(i, 1);
};

/** Run an op; surface failures instead of swallowing them. */
export async function attempt<T>(fn: () => Promise<T>): Promise<T | undefined> {
  try {
    return await fn();
  } catch (e) {
    toast((e as Error).message || 'Something went wrong.', { tone: 'error' });
  }
}
