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
  <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true">
    <div
      v-for="n in count"
      :key="n"
      class="surface-floating rounded-2xl p-5"
    >
      <div class="shimmer-inset h-3 w-28 rounded-full" />
      <div class="shimmer-inset mt-4 h-8 w-36 rounded-xl" />
      <div class="shimmer-inset mt-3 h-3 w-20 rounded-full" />
    </div>
  </div>
</template>
