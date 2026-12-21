import { browser } from 'wxt/browser';

export type Op =
  | 'createWorkspace' | 'updateWorkspace' | 'deleteWorkspace' | 'moveWorkspace'
  | 'createFolder' | 'updateFolder' | 'deleteFolder'
  | 'switchTo' | 'openInNewWindow' | 'openUrl' | 'openCollection' | 'unbind'
  | 'addCollection' | 'updateCollection' | 'deleteCollection'
  | 'saveLink' | 'moveLink' | 'removeLink' | 'sendTab'
  | 'toggleFavorite' | 'setTheme' | 'undo' | 'importData' | 'restoreSnapshot';
export type OpArgs = unknown[];

/** Every change goes through the background worker, the single writer. */
export async function call<T = unknown>(op: Op, ...args: unknown[]): Promise<T> {
  const res = (await browser.runtime.sendMessage({ op, args })) as { ok: boolean; result?: T; error?: string } | undefined;
  if (!res) throw new Error('YATM\'s background worker did not answer. Reload the extension.');
  if (!res.ok) throw new Error(res.error);
  return res.result as T;
}
