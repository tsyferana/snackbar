<script setup lang="ts">
withDefaults(
  defineProps<{
    rows?: number;
  }>(),
  {
    rows: 5,
  },
);
</script>

<template>
  <div class="overflow-hidden rounded-2xl border border-[#C9A227]/15 bg-surface-card" aria-busy="true">
    <div class="border-b border-line-subtle bg-surface-elevated/70 px-5 py-3.5">
      <div class="h-4 w-48 animate-pulse rounded bg-ink-muted/15" />
    </div>
    <div class="divide-y divide-line-subtle">
      <div v-for="n in rows" :key="n" class="flex items-center justify-between gap-4 px-5 py-4">
        <div class="h-4 w-20 animate-pulse rounded bg-ink-muted/15" />
        <div class="h-4 w-32 animate-pulse rounded bg-ink-muted/15" />
        <div class="hidden h-4 w-24 animate-pulse rounded bg-ink-muted/10 sm:block" />
        <div class="h-7 w-24 animate-pulse rounded-lg bg-[#C9A227]/15" />
      </div>
    </div>
  </div>
</template>
