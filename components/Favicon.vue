<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { faviconFor } from '@/composables/store';
import { hostOf } from '@/utils/state';

const props = defineProps<{ url: string; icon?: string; size?: number }>();
const failed = ref(false);
const src = computed(() => (failed.value ? undefined : faviconFor(props.url, props.icon)));
const letter = computed(() => (hostOf(props.url)[0] ?? '•').toUpperCase());
watch(() => props.url, () => (failed.value = false));
</script>

<template>
  <span class="fav" :style="{ '--s': `${size ?? 16}px` }" aria-hidden="true">
    <img v-if="src" :src="src" alt="" loading="lazy" @error="failed = true" />
    <span v-else>{{ letter }}</span>
  </span>
</template>

<style scoped>
.fav {
  width: var(--s); height: var(--s); flex: none;
  display: inline-grid; place-items: center;
  border-radius: 5px;
  background: rgb(255 255 255 / 0.08);
  font: calc(var(--s) * 0.6)/1 var(--mono);
  color: var(--text-2);
  overflow: hidden;
}
img { width: 100%; height: 100%; object-fit: contain; }
</style>
