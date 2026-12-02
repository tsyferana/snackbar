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
  <div class="surface-floating rounded-2xl p-4" aria-busy="true">
    <div class="surface-inset mb-3 rounded-xl px-5 py-3.5">
      <div class="shimmer-inset h-4 w-48 rounded-lg" />
    </div>
    <div class="space-y-2.5">
      <div
        v-for="n in rows"
        :key="n"
        class="surface-raised flex items-center justify-between gap-4 rounded-xl px-5 py-4"
      >
        <div class="shimmer-inset h-4 w-20 rounded-lg" />
        <div class="shimmer-inset h-4 w-32 rounded-lg" />
        <div class="shimmer-inset hidden h-4 w-24 rounded-lg sm:block" />
        <div class="shimmer-inset h-7 w-24 rounded-full" />
      </div>
    </div>
  </div>
</template>
