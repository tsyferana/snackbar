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
      class="surface-floating rounded-2xl"
    >
      <div class="shimmer-inset aspect-[4/3] w-full rounded-t-2xl" />
      <div class="space-y-3 p-5">
        <div class="shimmer-inset h-3 w-20 rounded-full" />
        <div class="shimmer-inset h-5 w-3/4 rounded-lg" />
        <div class="shimmer-inset h-3 w-full rounded-lg" />
        <div class="flex items-center justify-between pt-2">
          <div class="shimmer-inset h-5 w-24 rounded-lg" />
          <div class="shimmer-inset h-10 w-28 rounded-xl" />
        </div>
      </div>
    </div>
  </div>
</template>
