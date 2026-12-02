<script lang="ts">
let searchFieldUid = 0;
function nextSearchFieldId(): string {
  searchFieldUid += 1;
  return `search-field-${searchFieldUid}`;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { Search, X } from 'lucide-vue-next';

interface Props {
  modelValue: string;
  id?: string;
  placeholder?: string;
  ariaLabel?: string;
  rounded?: '2xl' | 'full';
  disabled?: boolean;
  clearable?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  id: undefined,
  placeholder: 'Rechercher...',
  ariaLabel: undefined,
  rounded: '2xl',
  disabled: false,
  clearable: true,
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
  clear: [];
}>();

const fallbackId = nextSearchFieldId();
const inputId = computed(() => props.id ?? fallbackId);

function onInput(event: Event): void {
  emit('update:modelValue', (event.target as HTMLInputElement).value);
}

function clearValue(): void {
  emit('update:modelValue', '');
  emit('clear');
}
</script>

<template>
  <div
    class="field flex min-h-[48px] items-center gap-3 px-4"
    :class="[
      rounded === 'full' ? 'rounded-full' : 'rounded-2xl',
      disabled ? 'field-disabled' : '',
    ]"
  >
    <Search
      class="field-icon h-5 w-5 shrink-0 text-primary transition-colors"
      aria-hidden="true"
    />
    <input
      :id="inputId"
      type="search"
      :value="modelValue"
      :placeholder="placeholder"
      :aria-label="ariaLabel ?? placeholder"
      :disabled="disabled"
      class="min-w-0 flex-1 rounded-[inherit] bg-transparent py-2.5 text-sm text-ink-strong placeholder:text-ink-muted/60"
      @input="onInput"
    />
    <button
      v-if="clearable && modelValue && !disabled"
      type="button"
      aria-label="Effacer la recherche"
      class="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted/70 transition hover:text-gold-text"
      @click="clearValue"
    >
      <X class="h-4 w-4" aria-hidden="true" />
    </button>
  </div>
</template>
