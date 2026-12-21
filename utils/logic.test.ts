import { describe, expect, it } from 'vitest';
import { fromV1, parseImport } from './migrate';
import { rank, score } from './search';
import { isSyncable } from './state';

describe('migrate v1', () => {
  const v1 = {
    workspaces: {
      '1': { name: 'Client', tabs: [{ title: 'Repo', url: 'https://github.com/x' }], resourceCategories: { General: [{ url: 'https://docs.x' }], Design: [] }, folderId: 'f1', categoryStates: { Design: true } },
      '2': { name: 'Old', tabs: [], resources: [{ title: 'A', url: 'https://a.x' }, { title: 'broken' }] },
    },
    folders: { f1: { name: 'Work' } },
    favoriteTabs: ['https://github.com/x'],
  };

  it('keeps workspaces, folders, tabs and collections', () => {
    const s = fromV1(v1);
    expect(s.folders).toEqual([{ id: 'f1', name: 'Work', collapsed: false }]);
    expect(s.workspaces.map((w) => w.name)).toEqual(['Client', 'Old']);
    expect(s.workspaces[0]!.folderId).toBe('f1');
    expect(s.workspaces[0]!.tabs[0]!.url).toBe('https://github.com/x');
    expect(s.workspaces[0]!.collections.map((c) => c.name)).toEqual(['Resources', 'Design']);
    expect(s.workspaces[0]!.collections[1]!.collapsed).toBe(true);
    expect(s.workspaces[0]!.collections[0]!.links[0]!.title).toBe('https://docs.x');
    expect(s.workspaces[1]!.collections[0]!.links).toHaveLength(1); // link without url dropped
    expect(s.favorites).toEqual(['https://github.com/x']);
  });

  it('parses v1 backups, v2 exports, and rejects junk', () => {
    expect(parseImport({ ...v1, exportDate: 'x', version: '1.1' }).workspaces).toHaveLength(2);
    const v2 = fromV1(v1);
    expect(parseImport({ app: 'yatm', state: v2 }).workspaces[0]!.id).toBe('1');
    expect(() => parseImport({ foo: 1 })).toThrow();
    expect(() => parseImport(null)).toThrow();
  });
});

describe('search', () => {
  it('prefers direct and word-start matches', () => {
    expect(score('git', 'GitHub')).toBeGreaterThan(score('git', 'legit things'));
    expect(score('gh', 'GitHub')).toBeGreaterThan(0);
    expect(score('zz', 'GitHub')).toBe(-1);
    expect(rank(['legit', 'GitHub', 'nope'], 'git', (x) => x)).toEqual(['GitHub', 'legit']);
  });
});

describe('isSyncable', () => {
  const own = 'chrome-extension://abc/';
  it('skips own pages and blank tabs', () => {
    expect(isSyncable('https://x.dev', own)).toBe(true);
    expect(isSyncable('chrome-extension://abc/dashboard.html', own)).toBe(false);
    expect(isSyncable('chrome://newtab/', own)).toBe(false);
    expect(isSyncable('about:newtab', own)).toBe(false);
    expect(isSyncable('chrome://settings/', own)).toBe(true);
    expect(isSyncable(undefined, own)).toBe(false);
  });
});
