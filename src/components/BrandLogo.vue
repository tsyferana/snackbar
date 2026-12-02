<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { UtensilsCrossed } from 'lucide-vue-next';

const props = withDefaults(
  defineProps<{
    src?: string | null;
    alt?: string;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    surface?: 'dark' | 'light' | 'auto';
  }>(),
  {
    src: null,
    alt: 'Logo établissement',
    size: 'md',
    surface: 'auto',
  },
);

const imageFailed = ref(false);

watch(
  () => props.src,
  () => {
    imageFailed.value = false;
  },
);

const showImage = computed(() => Boolean(props.src && !imageFailed.value));

const sizeClass = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'h-9 w-9 rounded-xl';
    case 'lg':
      return 'h-12 w-12 rounded-xl';
    case 'xl':
      return 'h-16 w-16 rounded-2xl';
    default:
      return 'h-10 w-10 rounded-xl';
  }
});

const iconSizeClass = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'h-4.5 w-4.5';
    case 'lg':
      return 'h-6 w-6';
    case 'xl':
      return 'h-8 w-8';
    default:
      return 'h-5 w-5';
  }
});
</script>

<template>
  <span
    class="inline-flex shrink-0 items-center justify-center overflow-hidden transition-all duration-300"
    :class="[
      sizeClass,
      showImage
        ? surface === 'light'
          ? 'border border-black/10 bg-white shadow-sm'
          : 'border border-primary/35 bg-bg-elevated shadow-[0_4px_16px_rgb(var(--color-primary-vivid)/0.25)]'
        : 'bg-gradient-to-br from-primary-light via-primary-vivid to-primary text-on-primary shadow-[0_4px_16px_rgb(var(--color-primary-vivid)/0.35)]',
    ]"
  >
    <img
      v-if="showImage && src"
      :src="src"
      :alt="alt"
      class="h-full w-full object-contain p-0.5"
      @error="imageFailed = true"
    />
    <UtensilsCrossed v-else :class="iconSizeClass" aria-hidden="true" />
  </span>
</template>
