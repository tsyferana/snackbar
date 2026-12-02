<script setup lang="ts">
import { useScrollProgress } from '@/composables/useScrollProgress';

const { progress } = useScrollProgress();
</script>

<template>
  <div
    class="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2.5px] bg-transparent"
    aria-hidden="true"
  >
    <div
      class="h-full bg-gradient-to-r from-primary via-primary-light to-primary-vivid shadow-[0_0_10px_rgb(var(--color-primary-vivid)/0.65)] transition-[width] duration-75 ease-out"
      :style="{ width: `${progress}%` }"
    />
  </div>
</template>
