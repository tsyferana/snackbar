<script setup lang="ts">
import { computed } from 'vue';
import { AlertTriangle, CheckCircle2 } from 'lucide-vue-next';
import { evaluateContrast } from '@/utils/colors';

interface Props {
  foreground: string;
  background: string;
  label?: string;
}

const props = withDefaults(defineProps<Props>(), {
  label: 'Contraste',
});

const result = computed(() => evaluateContrast(props.foreground, props.background));
</script>

<template>
  <div
    class="inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs"
    :class="
      result.levelAA
        ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-200 light:bg-emerald-500/10 light:text-emerald-800'
        : result.levelLargeAA
          ? 'border-amber-500/40 bg-amber-500/15 text-amber-200 light:bg-amber-500/10 light:text-amber-800'
          : 'border-rose-500/45 bg-rose-500/15 text-rose-200 light:bg-rose-50 light:text-rose-800'
    "
  >
    <CheckCircle2 v-if="result.levelAA" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    <AlertTriangle v-else class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    <span class="font-medium">{{ label }} :</span>
    <span class="font-bold tabular-nums">{{ result.ratio.toFixed(1) }}:1</span>
    <span class="rounded bg-black/20 px-1.5 py-0.5 text-[10px] font-bold uppercase light:bg-black/10">
      {{ result.levelAAA ? 'AAA' : result.levelAA ? 'AA' : 'Faible (<4.5)' }}
    </span>
  </div>
</template>
