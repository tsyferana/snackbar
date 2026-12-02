<script lang="ts">
let baseSelectUid = 0;
function nextBaseSelectId(): string {
  baseSelectUid += 1;
  return `base-select-${baseSelectUid}`;
}

export interface SelectOption<T extends string | number = string> {
  label: string;
  value: T;
}
</script>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { AlertCircle, Check, ChevronDown } from 'lucide-vue-next';

interface Props {
  modelValue: string | number;
  options: SelectOption<string | number>[];
  id?: string;
  label?: string;
  required?: boolean;
  ariaLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  error?: string | null;
  invalid?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  id: undefined,
  label: undefined,
  required: false,
  ariaLabel: undefined,
  placeholder: 'Sélectionner...',
  disabled: false,
  error: null,
  invalid: false,
});

const emit = defineEmits<{
  'update:modelValue': [value: string | number];
}>();

const fallbackId = nextBaseSelectId();
const triggerId = computed(() => props.id ?? fallbackId);
const listboxId = computed(() => `${triggerId.value}-listbox`);
const errorId = computed(() => `${triggerId.value}-error`);

const rootRef = ref<HTMLElement | null>(null);
const triggerRef = ref<HTMLButtonElement | null>(null);
const isOpen = ref(false);
const activeIndex = ref(0);

const isInvalid = computed(() => Boolean(props.error) || props.invalid);

const selectedOption = computed(() =>
  props.options.find((opt) => opt.value === props.modelValue) ?? null,
);

const activeDescendantId = computed(() =>
  isOpen.value && props.options[activeIndex.value]
    ? `${listboxId.value}-opt-${activeIndex.value}`
    : undefined,
);

watch(isOpen, (open) => {
  if (open) {
    const idx = props.options.findIndex((opt) => opt.value === props.modelValue);
    activeIndex.value = idx >= 0 ? idx : 0;
  }
});

function toggleMenu(): void {
  if (props.disabled) return;
  isOpen.value = !isOpen.value;
}

function closeMenu(focusTrigger = false): void {
  isOpen.value = false;
  if (focusTrigger) {
    triggerRef.value?.focus();
  }
}

function selectOption(opt: SelectOption<string | number>): void {
  emit('update:modelValue', opt.value);
  closeMenu(true);
}

function onTriggerKeydown(event: KeyboardEvent): void {
  if (props.disabled) return;

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    if (!isOpen.value) {
      isOpen.value = true;
    } else if (props.options.length > 0) {
      activeIndex.value = (activeIndex.value + 1) % props.options.length;
    }
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    if (!isOpen.value) {
      isOpen.value = true;
    } else if (props.options.length > 0) {
      activeIndex.value = (activeIndex.value - 1 + props.options.length) % props.options.length;
    }
  } else if (event.key === 'Home' && isOpen.value && props.options.length > 0) {
    event.preventDefault();
    activeIndex.value = 0;
  } else if (event.key === 'End' && isOpen.value && props.options.length > 0) {
    event.preventDefault();
    activeIndex.value = props.options.length - 1;
  } else if ((event.key === 'Enter' || event.key === ' ') && isOpen.value) {
    event.preventDefault();
    const chosen = props.options[activeIndex.value];
    if (chosen) selectOption(chosen);
  } else if (event.key === 'Escape' && isOpen.value) {
    event.preventDefault();
    closeMenu(true);
  } else if (event.key === 'Tab' && isOpen.value) {
    closeMenu(false);
  }
}

function onDocumentPointerDown(event: MouseEvent): void {
  if (!isOpen.value) return;
  const target = event.target as Node | null;
  if (rootRef.value && target && !rootRef.value.contains(target)) {
    closeMenu(false);
  }
}

onMounted(() => {
  document.addEventListener('mousedown', onDocumentPointerDown);
});

onUnmounted(() => {
  document.removeEventListener('mousedown', onDocumentPointerDown);
});
</script>

<template>
  <div ref="rootRef" class="relative">
    <label
      v-if="label"
      :for="triggerId"
      class="mb-1.5 block text-xs font-semibold text-ink-main"
    >
      {{ label }}
      <span v-if="required" class="text-rose-400" aria-hidden="true">*</span>
    </label>

    <div
      class="field flex min-h-[46px] items-center rounded-2xl"
      :class="[
        isInvalid ? 'field-error' : '',
        disabled ? 'field-disabled' : '',
      ]"
    >
      <button
        :id="triggerId"
        ref="triggerRef"
        type="button"
        role="combobox"
        :aria-label="label ? undefined : ariaLabel"
        :aria-expanded="isOpen"
        aria-haspopup="listbox"
        :aria-controls="listboxId"
        :aria-activedescendant="activeDescendantId"
        :aria-invalid="isInvalid || undefined"
        :aria-describedby="error ? errorId : undefined"
        :disabled="disabled"
        class="flex min-h-[46px] w-full items-center justify-between gap-2 rounded-[inherit] bg-transparent px-4 py-2 text-left text-sm"
        @click="toggleMenu"
        @keydown="onTriggerKeydown"
      >
        <span
          class="truncate"
          :class="selectedOption ? 'text-ink-strong' : 'text-ink-muted/60'"
        >
          {{ selectedOption ? selectedOption.label : placeholder }}
        </span>
        <ChevronDown
          class="field-icon h-4 w-4 shrink-0 text-primary transition-transform duration-200"
          :class="isOpen ? 'rotate-180' : ''"
          aria-hidden="true"
        />
      </button>
    </div>

    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 -translate-y-1 scale-98"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 -translate-y-1 scale-98"
    >
      <ul
        v-if="isOpen"
        :id="listboxId"
        role="listbox"
        :aria-label="label ?? ariaLabel ?? placeholder"
        class="surface-floating absolute right-0 left-0 z-[90] mt-2 max-h-64 overflow-y-auto rounded-2xl bg-bg-elevated p-1.5"
      >
        <li
          v-for="(option, index) in options"
          :id="`${listboxId}-opt-${index}`"
          :key="String(option.value)"
          role="option"
          :aria-selected="option.value === modelValue"
          class="flex min-h-[42px] cursor-pointer items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-sm transition"
          :class="[
            option.value === modelValue
              ? 'bg-primary/18 font-semibold text-gold-text'
              : activeIndex === index
                ? 'bg-bg-light text-ink-strong'
                : 'text-ink-main hover:bg-bg-light/80 hover:text-ink-strong',
          ]"
          @mouseenter="activeIndex = index"
          @click="selectOption(option)"
        >
          <span class="truncate">{{ option.label }}</span>
          <Check
            v-if="option.value === modelValue"
            class="h-4 w-4 shrink-0 text-primary"
            aria-hidden="true"
          />
        </li>
      </ul>
    </Transition>

    <p
      v-if="error"
      :id="errorId"
      class="mt-1.5 flex items-center gap-1.5 text-xs text-rose-300 light:text-rose-700"
    >
      <AlertCircle class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{{ error }}</span>
    </p>
  </div>
</template>
