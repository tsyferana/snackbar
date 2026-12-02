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
      class="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all duration-200 disabled:opacity-40"
      :class="[
        active
          ? 'scale-105 bg-primary-vivid text-on-primary shadow-active3d'
          : danger
            ? 'btn-3d-secondary text-ink-muted/80 hover:text-rose-400 light:hover:text-rose-700'
            : 'btn-3d-secondary text-ink-muted/85 hover:text-gold-text',
      ]"
      @focus="showTooltip = true"
      @blur="showTooltip = false"
      @click="emit('click')"
    >
      <slot />

      <span
        v-if="badge > 0"
        class="pill-3d absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums"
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
        class="surface-floating pointer-events-none absolute top-1/2 left-full ml-3 hidden -translate-y-1/2 rounded-xl bg-surface-card/95 px-3 py-1.5 text-xs font-medium text-ink-main whitespace-nowrap backdrop-blur-md sm:block"
      >
        {{ props.label }}
      </span>
    </Transition>
  </div>
</template>
