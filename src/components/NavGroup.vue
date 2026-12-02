<script setup lang="ts">
defineProps<{
  ariaLabel?: string;
}>();
</script>

<template>
  <div
    class="surface-floating flex shrink-0 flex-col items-center gap-1.5 rounded-full bg-surface-card/95 p-1.5 backdrop-blur-xl"
    :aria-label="ariaLabel"
  >
    <slot />
  </div>
</template>
