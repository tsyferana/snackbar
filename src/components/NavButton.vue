<script setup lang="ts">
import { ref } from 'vue';

const props = withDefaults(
  defineProps<{
    label: string;
    active?: boolean;
    badge?: number;
    danger?: boolean;
    disabled?: boolean;
  }>(),
  {
    active: false,
    badge: 0,
    danger: false,
    disabled: false,
  },
);

const emit = defineEmits<{
  click: [];
}>();

const showTooltip = ref(false);
const buttonRef = ref<HTMLButtonElement | null>(null);

defineExpose({
  focus: () => buttonRef.value?.focus(),
});
</script>

<template>
  <div
    class="relative flex items-center justify-center"
    @mouseenter="showTooltip = true"
    @mouseleave="showTooltip = false"
  >
    <button
      ref="buttonRef"
      type="button"
      :disabled="disabled"
      :aria-label="label"
      :aria-current="active ? 'page' : undefined"
      data-floating-nav-btn="true"
      class="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-vivid disabled:opacity-40"
      :class="[
        active
          ? 'scale-105 bg-primary-vivid text-on-primary shadow-[0_4px_16px_rgb(var(--color-primary-vivid)/0.45)]'
          : danger
            ? 'text-ink-muted/75 hover:bg-rose-500/20 hover:text-rose-300 light:hover:text-rose-700'
            : 'text-ink-muted/75 hover:bg-surface-elevated hover:text-gold-text',
      ]"
      @focus="showTooltip = true"
      @blur="showTooltip = false"
      @click="emit('click')"
    >
      <slot />

      <span
        v-if="badge > 0"
        class="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums shadow"
        :class="
          active
            ? 'bg-bg-deep text-primary-light'
            : 'bg-primary-vivid text-on-primary'
        "
      >
        {{ badge > 99 ? '99+' : badge }}
      </span>
    </button>

    <!-- Tooltip (opens to the right of the left-hand vertical dock) -->
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 -translate-x-1 scale-95"
      enter-to-class="opacity-100 translate-x-0 scale-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 translate-x-0 scale-100"
      leave-to-class="opacity-0 -translate-x-1 scale-95"
    >
      <span
        v-if="showTooltip"
        role="tooltip"
        class="pointer-events-none absolute top-1/2 left-full ml-3 hidden -translate-y-1/2 rounded-lg border border-primary/30 bg-surface-card/95 px-2.5 py-1 text-xs font-medium text-ink-main whitespace-nowrap shadow-xl backdrop-blur-md sm:block"
      >
        {{ props.label }}
      </span>
    </Transition>
  </div>
</template>
