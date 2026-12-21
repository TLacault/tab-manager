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
  height: 34px;
  border-radius: var(--r);
  padding-right: 4px;
}
.row:hover { background: var(--cell-hi); }
.row.drop-before::before {
  content: ''; position: absolute; left: 6px; right: 6px; top: -1px; height: 2px;
  background: var(--plate); border-radius: 2px;
}
.main {
  flex: 1; min-width: 0; height: 100%;
  display: flex; align-items: center; gap: 10px;
  padding: 0 8px;
  text-align: left;
  border-radius: var(--r);
}
.title { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.host { flex: 1 1 0; min-width: 40px; color: var(--text-3); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.active .title { font-weight: 560; }
.active::after {
  content: ''; position: absolute; left: -9px; top: 10px; bottom: 10px; width: 3px;
  background: var(--plate); border-radius: 0 2px 2px 0;
}
.muted .title { color: var(--text-2); }
.actions { display: flex; gap: 1px; opacity: 0; transition: opacity 100ms; }
.row:hover .actions, .row:focus-within .actions { opacity: 1; }
.star.on { color: var(--plate); }
.star.on :deep(svg) { fill: currentColor; }
.row:has(.star.on) .actions { opacity: 1; }
.row:has(.star.on):not(:hover) .actions > :not(.star) { visibility: hidden; }
@container (max-width: 380px) { .host { display: none; } }
</style>
