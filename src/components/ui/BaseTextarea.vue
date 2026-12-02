<script lang="ts">
let baseTextareaUid = 0;
function nextBaseTextareaId(): string {
  baseTextareaUid += 1;
  return `base-textarea-${baseTextareaUid}`;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { AlertCircle } from 'lucide-vue-next';

interface Props {
  modelValue: string;
  id?: string;
  label?: string;
  required?: boolean;
  rows?: number;
  maxlength?: number;
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
  error?: string | null;
  invalid?: boolean;
  describedBy?: string;
  helpText?: string;
}

const props = withDefaults(defineProps<Props>(), {
  id: undefined,
  label: undefined,
  required: false,
  rows: 3,
  maxlength: undefined,
  placeholder: undefined,
  ariaLabel: undefined,
  disabled: false,
  error: null,
  invalid: false,
  describedBy: undefined,
  helpText: undefined,
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const fallbackId = nextBaseTextareaId();
const textareaId = computed(() => props.id ?? fallbackId);
const errorId = computed(() => `${textareaId.value}-error`);
const helpId = computed(() => `${textareaId.value}-help`);

const isInvalid = computed(() => Boolean(props.error) || props.invalid);

const computedDescribedBy = computed(() => {
  const ids: string[] = [];
  if (props.describedBy) ids.push(props.describedBy);
  if (props.error) ids.push(errorId.value);
  else if (props.helpText) ids.push(helpId.value);
  return ids.length > 0 ? ids.join(' ') : undefined;
});

function onInput(event: Event): void {
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value);
}
</script>

<template>
  <div>
    <label
      v-if="label"
      :for="textareaId"
      class="mb-1.5 block text-xs font-semibold text-ink-main"
    >
      {{ label }}
      <span v-if="required" class="text-rose-400" aria-hidden="true">*</span>
    </label>

    <div
      class="field rounded-2xl p-3.5"
      :class="[
        isInvalid ? 'field-error' : '',
        disabled ? 'field-disabled' : '',
      ]"
    >
      <textarea
        :id="textareaId"
        :value="modelValue"
        :rows="rows"
        :maxlength="maxlength"
        :placeholder="placeholder"
        :aria-label="label ? undefined : ariaLabel"
        :aria-invalid="isInvalid || undefined"
        :aria-describedby="computedDescribedBy"
        :required="required"
        :disabled="disabled"
        class="w-full resize-y rounded-[inherit] bg-transparent text-sm text-ink-strong placeholder:text-ink-muted/55"
        @input="onInput"
      />
    </div>

    <p
      v-if="error"
      :id="errorId"
      class="mt-1.5 flex items-center gap-1.5 text-xs text-rose-300 light:text-rose-700"
    >
      <AlertCircle class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{{ error }}</span>
    </p>
    <p
      v-else-if="helpText"
      :id="helpId"
      class="mt-1.5 text-[11px] text-ink-muted/60"
    >
      {{ helpText }}
    </p>
  </div>
</template>
