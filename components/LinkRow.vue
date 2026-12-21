<script setup lang="ts">
import { computed } from 'vue';
import { Star } from '@lucide/vue';
import Favicon from './Favicon.vue';
import { store } from '@/composables/store';
import { hostOf } from '@/utils/state';
import { call } from '@/utils/rpc';
import { attempt } from '@/composables/toast';

const props = defineProps<{ url: string; title: string; icon?: string; active?: boolean; muted?: boolean; dropBefore?: boolean }>();
const emit = defineEmits<{ open: [e: MouseEvent] }>();
const fav = computed(() => store.state.favorites.includes(props.url));
</script>

<template>
  <li class="row" :class="{ active, muted, 'drop-before': dropBefore }">
    <button class="main" :title="url" @click="emit('open', $event)" @auxclick.middle="emit('open', $event)">
      <Favicon :url="url" :icon="icon" />
      <span class="title">{{ title }}</span>
      <span class="host">{{ hostOf(url) }}</span>
    </button>
    <div class="actions">
      <button class="icon-btn star" :class="{ on: fav }" :aria-label="fav ? 'Remove from favourites' : 'Add to favourites'" :aria-pressed="fav" @click="attempt(() => call('toggleFavorite', url))">
        <Star />
      </button>
      <slot />
    </div>
  </li>
</template>

<style scoped>
.row {
  position: relative;
  display: flex; align-items: center;
  height: 44px;
  border-radius: 14px;
  padding-right: 6px;
  transition: background var(--fast), box-shadow var(--fast);
}
.row:hover { background: rgb(255 255 255 / 0.06); box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.06); }
.row.drop-before::before {
  content: ''; position: absolute; left: 14px; right: 14px; top: -1px; height: 2px;
  background: var(--accent); border-radius: 2px; box-shadow: 0 0 12px var(--accent);
}
.main {
  flex: 1; min-width: 0; height: 100%;
  display: flex; align-items: center; gap: 12px;
  padding: 0 14px;
  text-align: left;
  border-radius: 14px;
}
.title { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--fg); font-size: 14.5px; font-weight: 480; transition: color var(--fast); }
.row:hover .title { color: var(--fg); }
.host { flex: 1 1 0; min-width: 40px; color: var(--fg-2); font: 11.5px/1 var(--mono); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.active .main::after {
  content: 'active'; flex: none;
  font: 11px/1 var(--mono); color: var(--accent);
  padding: 4px 8px; border-radius: 999px; border: 1px solid color-mix(in oklab, var(--accent) 45%, transparent);
}
.muted .title { color: var(--text-2); }
.actions { display: flex; gap: 2px; opacity: 0; transform: translateX(6px); transition: opacity var(--fast), transform var(--med) var(--ease); }
.row:hover .actions, .row:focus-within .actions { opacity: 1; transform: none; }
.star.on { color: var(--accent); }
.star.on :deep(svg) { fill: currentColor; }
.row:has(.star.on) .actions { opacity: 1; transform: none; }
.row:has(.star.on):not(:hover, :focus-within) .actions > :not(.star) { visibility: hidden; }
@container (max-width: 420px) { .host { display: none; } }
</style>
