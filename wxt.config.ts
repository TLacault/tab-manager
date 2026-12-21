import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-vue'],
  manifestVersion: 3,
  manifest: ({ browser }) => ({
    name: 'YATM: workspaces for your tabs',
    short_name: 'YATM',
    description: 'Keep every project in its own workspace: swap a window\'s tabs in one keystroke, save resources, find anything with ⌘K. Local only.',
    permissions: ['tabs', 'storage', 'contextMenus', ...(browser === 'firefox' ? [] : ['favicon'])],
    action: { default_title: 'YATM' },
    commands: {
      ...(browser === 'firefox'
        ? { _execute_sidebar_action: { suggested_key: { default: 'Alt+Shift+Y' }, description: 'Toggle the YATM sidebar' } }
        : { _execute_action: { suggested_key: { default: 'Alt+Shift+Y' }, description: 'Open the YATM side panel' } }),
      'open-dashboard': { suggested_key: { default: 'Alt+Shift+D' }, description: 'Open the YATM dashboard' },
      'save-tab': { suggested_key: { default: 'Alt+Shift+S' }, description: 'Save the current tab to this window\'s workspace' },
    },
    ...(browser === 'firefox' && {
      browser_specific_settings: {
        gecko: {
          id: 'yatm@timlacault.dev',
          strict_min_version: '142.0',
          data_collection_permissions: { required: ['none'] },
        },
      },
    }),
  }),
});
