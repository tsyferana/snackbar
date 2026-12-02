<script setup lang="ts">
import { computed } from 'vue';
import { ArrowUp } from 'lucide-vue-next';
import { useScrollPosition } from '@/composables/useScrollPosition';
import { prefersReducedMotionNow } from '@/composables/useReducedMotion';

const { scrollY } = useScrollPosition(400);
const visible = computed(() => scrollY.value > 400);

function scrollToTop(): void {
  window.scrollTo({
    top: 0,
    behavior: prefersReducedMotionNow() ? 'auto' : 'smooth',
  });
}
</script>

<template>
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="opacity-0 translate-y-3 scale-95"
    enter-to-class="opacity-100 translate-y-0 scale-100"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="opacity-100 translate-y-0 scale-100"
    leave-to-class="opacity-0 translate-y-3 scale-95"
  >
    <button
      v-if="visible"
      type="button"
      aria-label="Retour en haut de la page"
      class="surface-floating fixed bottom-6 left-5 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-surface-card/95 text-gold-text backdrop-blur-md transition hover:bg-primary-vivid hover:text-on-primary active:shadow-pressed"
      @click="scrollToTop"
    >
      <ArrowUp class="h-5 w-5" />
    </button>
  </Transition>
</template>
