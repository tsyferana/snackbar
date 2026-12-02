<script setup lang="ts">
withDefaults(
  defineProps<{
    count?: number;
  }>(),
  {
    count: 6,
  },
);
</script>

<template>
  <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true" aria-label="Chargement des produits">
    <div
      v-for="n in count"
      :key="n"
      class="overflow-hidden rounded-2xl border border-[#C9A227]/15 bg-surface-card"
    >
      <div class="aspect-[4/3] w-full animate-pulse bg-surface-elevated" />
      <div class="space-y-3 p-5">
        <div class="h-3 w-20 animate-pulse rounded bg-ink-muted/15" />
        <div class="h-5 w-3/4 animate-pulse rounded bg-ink-muted/15" />
        <div class="h-3 w-full animate-pulse rounded bg-ink-muted/10" />
        <div class="flex items-center justify-between pt-2">
          <div class="h-5 w-24 animate-pulse rounded bg-[#C9A227]/20" />
          <div class="h-10 w-28 animate-pulse rounded-xl bg-ink-muted/15" />
        </div>
      </div>
    </div>
  </div>
</template>
