<!--
The portfolio's backdrop: a slow, very dark blue mesh gradient (Paper Shaders) with grain.
Still under reduced motion, paused while hidden, capped at ~1 MP since it is a soft gradient.
-->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { ShaderFitOptions, ShaderMount, getShaderColorFromString, meshGradientFragmentShader } from '@paper-design/shaders';

const el = ref<HTMLElement>();
let mount: ShaderMount | undefined;
const COLORS = ['#05070d', '#0b1530', '#070a14', '#16285c', '#0a1022'];
const speed = () => (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden ? 0 : 0.3);
const onVisibility = () => mount?.setSpeed(speed());

onMounted(() => {
  try {
    mount = new ShaderMount(el.value!, meshGradientFragmentShader, {
      u_colors: COLORS.map((c) => getShaderColorFromString(c)), u_colorsCount: COLORS.length,
      u_distortion: 0.8, u_swirl: 0.3, u_grainMixer: 0.1, u_grainOverlay: 0.1,
      u_fit: ShaderFitOptions.cover, u_scale: 1, u_rotation: 0, u_originX: 0.5, u_originY: 0.5,
      u_offsetX: 0, u_offsetY: 0, u_worldWidth: 0, u_worldHeight: 0,
    }, undefined, speed(), 0, 1, 1280 * 800);
  } catch {
    // No WebGL: the CSS fallback gradient below stays.
  }
  document.addEventListener('visibilitychange', onVisibility);
});
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibility);
  mount?.dispose();
});
</script>

<template>
  <div ref="el" class="backdrop" aria-hidden="true" />
</template>

<style scoped>
.backdrop {
  position: fixed; inset: 0; z-index: -1; pointer-events: none;
  background: radial-gradient(80% 70% at 85% 10%, #16285c, transparent 60%), radial-gradient(60% 60% at 10% 90%, #0b1530, transparent 60%), #05070d;
  animation: light 2.4s var(--ease) both;
}
@keyframes light { from { opacity: 0; } }
</style>
