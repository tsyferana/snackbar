<script setup lang="ts">
import { computed, ref, toRef } from 'vue';
import { useCountUp } from '@/composables/useCountUp';
import { formatNumber, formatPrice } from '@/utils/formatters';

const props = withDefaults(
  defineProps<{
    value: number;
    currency?: boolean;
    suffix?: string;
    prefix?: string;
    duration?: number;
    immediate?: boolean;
  }>(),
  {
    currency: false,
    suffix: '',
    prefix: '',
    duration: 900,
    immediate: false,
  },
);

const rootEl = ref<HTMLElement | null>(null);
const target = toRef(props, 'value');

const { displayValue } = useCountUp(target, {
  duration: props.duration,
  startImmediately: props.immediate,
  targetEl: rootEl,
});

const formatted = computed(() => {
  if (props.currency) {
    return formatPrice(displayValue.value);
  }
  return `${props.prefix}${formatNumber(displayValue.value)}${props.suffix}`;
});
</script>

<template>
  <span ref="rootEl" class="tabular-nums">{{ formatted }}</span>
</template>
