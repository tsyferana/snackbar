import { onMounted, onUnmounted, ref } from 'vue';

export function useScrollProgress() {
  const progress = ref(0);
  let rafId: number | null = null;

  function compute(): void {
    rafId = null;
    const doc = document.documentElement;
    const scrollTop = window.scrollY || doc.scrollTop || 0;
    const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
    if (maxScroll <= 0) {
      progress.value = 0;
      return;
    }
    progress.value = Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100));
  }

  function onScroll(): void {
    if (rafId !== null) return;
    rafId = window.requestAnimationFrame(compute);
  }

  onMounted(() => {
    compute();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
  });

  onUnmounted(() => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
    }
  });

  return { progress };
}
