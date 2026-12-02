import { onMounted, onUnmounted, ref } from 'vue';

export function useScrollPosition(threshold = 40) {
  const scrollY = ref(0);
  const isScrolled = ref(false);
  const direction = ref<'up' | 'down'>('up');

  let lastY = 0;
  let rafId: number | null = null;

  function update(): void {
    rafId = null;
    const currentY = window.scrollY || window.pageYOffset || 0;
    if (Math.abs(currentY - lastY) > 4) {
      direction.value = currentY > lastY ? 'down' : 'up';
      lastY = currentY;
    }
    scrollY.value = currentY;
    isScrolled.value = currentY > threshold;
  }

  function onScroll(): void {
    if (rafId !== null) return;
    rafId = window.requestAnimationFrame(update);
  }

  onMounted(() => {
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
  });

  onUnmounted(() => {
    window.removeEventListener('scroll', onScroll);
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
    }
  });

  return {
    scrollY,
    isScrolled,
    direction,
  };
}
