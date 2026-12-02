<script setup lang="ts">
withDefaults(
  defineProps<{
    count?: number;
  }>(),
  {
    count: 4,
  },
);
</script>

<template>
  <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true">
    <div
      v-for="n in count"
      :key="n"
      class="rounded-2xl border border-[#C9A227]/15 bg-[#111111] p-5"
    >
      <div class="h-3 w-28 animate-pulse rounded bg-white/10" />
      <div class="mt-4 h-8 w-36 animate-pulse rounded bg-[#C9A227]/20" />
      <div class="mt-3 h-3 w-20 animate-pulse rounded bg-white/5" />
    </div>
  </div>
</template>
