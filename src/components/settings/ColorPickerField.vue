<script setup lang="ts">
import { ref, watch } from 'vue';
import { AlertCircle } from 'lucide-vue-next';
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
  <div class="surface-raised rounded-xl p-3.5">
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
          class="surface-inset h-11 w-11 cursor-pointer rounded-xl p-1"
          @input="handleColorPicker"
        />
        <div
          class="field flex min-h-[44px] w-28 items-center rounded-xl px-3"
          :class="invalid ? 'field-error' : ''"
        >
          <input
            :id="`${id}-hex`"
            :value="textInput"
            type="text"
            maxlength="7"
            spellcheck="false"
            :aria-invalid="invalid || undefined"
            :aria-describedby="invalid ? `${id}-error` : undefined"
            class="w-full rounded-[inherit] bg-transparent font-mono text-xs uppercase"
            :class="invalid ? 'text-rose-300 light:text-rose-700' : 'text-ink-strong'"
            @input="handleTextInput"
            @blur="commitTextBlur"
          />
        </div>
      </div>
    </div>

    <p
      v-if="invalid"
      :id="`${id}-error`"
      class="mt-1.5 flex items-center gap-1.5 text-[11px] text-rose-300 light:text-rose-700"
    >
      <AlertCircle class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Code hexadécimal invalide (ex. #C9A227).</span>
    </p>
  </div>
</template>
