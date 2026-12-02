<script setup lang="ts">
withDefaults(
  defineProps<{
    lines?: number;
  }>(),
  {
    lines: 3,
  },
);
</script>

<template>
  <div class="space-y-3" aria-busy="true" aria-label="Chargement en cours">
    <div
      v-for="n in lines"
      :key="n"
      class="h-4 animate-pulse rounded bg-ink-muted/15"
      :class="n === lines ? 'w-2/3' : 'w-full'"
    />
  </div>
</template>
