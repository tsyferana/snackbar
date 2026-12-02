<script setup lang="ts">
defineProps<{
  ariaLabel?: string;
}>();
</script>

<template>
  <div
    class="flex shrink-0 flex-col items-center gap-1 rounded-full border border-[#C9A227]/20 bg-[#111111]/85 p-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.55),0_0_24px_rgba(201,162,39,0.08)] backdrop-blur-xl"
    :aria-label="ariaLabel"
  >
    <slot />
  </div>
</template>
