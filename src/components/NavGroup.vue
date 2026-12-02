<script setup lang="ts">
defineProps<{
  ariaLabel?: string;
}>();
</script>

<template>
  <div
    class="flex shrink-0 flex-col items-center gap-1 rounded-full border border-primary/25 bg-surface-card/90 p-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.55),0_0_24px_rgb(var(--color-primary)/0.08)] light:shadow-[0_12px_30px_rgba(28,23,18,0.12)] backdrop-blur-xl"
    :aria-label="ariaLabel"
  >
    <slot />
  </div>
</template>
