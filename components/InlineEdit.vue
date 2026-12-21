<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';

const props = defineProps<{ value: string; editing: boolean; label: string }>();
const emit = defineEmits<{ save: [value: string]; done: [] }>();
const draft = ref(props.value);
const input = ref<HTMLInputElement>();

watch(() => props.editing, async (on) => {
  if (!on) return;
  draft.value = props.value;
  await nextTick();
  input.value?.focus();
  input.value?.select();
}, { immediate: true });

function commit() {
  const v = draft.value.trim();
  if (v && v !== props.value) emit('save', v);
  emit('done');
}
</script>

<template>
  <input
    v-if="editing"
    ref="input"
    v-model="draft"
    class="inline-edit"
    :aria-label="label"
    maxlength="80"
    @keydown.enter.prevent="commit"
    @keydown.esc.prevent.stop="emit('done')"
    @blur="commit"
    @click.stop
  />
  <span v-else class="inline-text"><slot>{{ value }}</slot></span>
</template>

<style scoped>
.inline-edit {
  width: 100%; min-width: 0;
  font: inherit; color: inherit;
  padding: 2px 10px; margin: 0 -10px;
  border-radius: 999px;
  background: rgb(0 0 0 / 0.35);
  box-shadow: 0 0 0 1px var(--accent), 0 0 0 4px var(--accent-soft);
}
.inline-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
</style>
