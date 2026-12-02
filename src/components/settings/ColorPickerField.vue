<script setup lang="ts">
import { ref, watch } from 'vue';
import { isValidHex, normalizeHex } from '@/utils/colors';

interface Props {
  id: string;
  label: string;
  description?: string;
  modelValue: string;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  'update:modelValue': [hex: string];
}>();

const textInput = ref(props.modelValue);
const invalid = ref(false);

watch(
  () => props.modelValue,
  (val) => {
    textInput.value = val;
    invalid.value = false;
  },
);

function handleColorPicker(event: Event): void {
  const val = (event.target as HTMLInputElement).value;
  const normalized = normalizeHex(val, props.modelValue);
  textInput.value = normalized;
  invalid.value = false;
  emit('update:modelValue', normalized);
}

function handleTextInput(event: Event): void {
  const val = (event.target as HTMLInputElement).value;
  textInput.value = val;
  if (isValidHex(val)) {
    invalid.value = false;
    emit('update:modelValue', normalizeHex(val, props.modelValue));
  } else {
    invalid.value = true;
  }
}

function commitTextBlur(): void {
  if (isValidHex(textInput.value)) {
    const normalized = normalizeHex(textInput.value, props.modelValue);
    textInput.value = normalized;
    invalid.value = false;
    emit('update:modelValue', normalized);
  } else {
    textInput.value = props.modelValue;
    invalid.value = false;
  }
}
</script>

<template>
  <div class="rounded-xl border border-line-subtle bg-surface-elevated/70 p-3">
    <div class="flex items-center justify-between gap-2">
      <div class="min-w-0">
        <label :for="`${id}-hex`" class="block text-xs font-semibold text-ink-main">
          {{ label }}
        </label>
        <p v-if="description" class="truncate text-[11px] text-ink-muted/65">
          {{ description }}
        </p>
      </div>

      <div class="flex shrink-0 items-center gap-2">
        <input
          :id="`${id}-picker`"
          :value="normalizeHex(modelValue)"
          type="color"
          :aria-label="`Sélecteur de couleur : ${label}`"
          class="h-9 w-10 cursor-pointer rounded-lg border border-line-strong bg-transparent p-0.5"
          @input="handleColorPicker"
        />
        <input
          :id="`${id}-hex`"
          :value="textInput"
          type="text"
          maxlength="7"
          spellcheck="false"
          class="h-9 w-24 rounded-lg border bg-surface-card px-2.5 font-mono text-xs uppercase focus:outline-none"
          :class="
            invalid
              ? 'border-rose-500 text-rose-300 focus:border-rose-400'
              : 'border-line-strong text-ink-strong focus:border-primary-vivid'
          "
          @input="handleTextInput"
          @blur="commitTextBlur"
        />
      </div>
    </div>

    <p v-if="invalid" class="mt-1 text-[11px] text-rose-300 light:text-rose-700">
      Code hexadécimal invalide (ex. #C9A227).
    </p>
  </div>
</template>
