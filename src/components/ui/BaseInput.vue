<script lang="ts">
let baseInputUid = 0;
function nextBaseInputId(): string {
  baseInputUid += 1;
  return `base-input-${baseInputUid}`;
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { AlertCircle, Eye, EyeOff } from 'lucide-vue-next';

interface Props {
  modelValue: string | number;
  id?: string;
  label?: string;
  required?: boolean;
  type?: string;
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
  min?: string | number;
  max?: string | number;
  step?: string | number;
  maxlength?: number;
  autocomplete?: string;
  spellcheck?: boolean;
  error?: string | null;
  invalid?: boolean;
  describedBy?: string;
  helpText?: string;
  passwordToggle?: boolean;
  rounded?: '2xl' | 'xl' | 'full';
  mono?: boolean;
  tabular?: boolean;
  inputClass?: string;
}

const props = withDefaults(defineProps<Props>(), {
  id: undefined,
  label: undefined,
  required: false,
  type: 'text',
  placeholder: undefined,
  ariaLabel: undefined,
  disabled: false,
  min: undefined,
  max: undefined,
  step: undefined,
  maxlength: undefined,
  autocomplete: undefined,
  spellcheck: undefined,
  error: null,
  invalid: false,
  describedBy: undefined,
  helpText: undefined,
  passwordToggle: false,
  rounded: '2xl',
  mono: false,
  tabular: false,
  inputClass: '',
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
  blur: [event: FocusEvent];
}>();

const fallbackId = nextBaseInputId();
const inputId = computed(() => props.id ?? fallbackId);
const errorId = computed(() => `${inputId.value}-error`);
const helpId = computed(() => `${inputId.value}-help`);

const showPassword = ref(false);

const effectiveType = computed(() => {
  if (props.passwordToggle && props.type === 'password') {
    return showPassword.value ? 'text' : 'password';
  }
  return props.type;
});

const isInvalid = computed(() => Boolean(props.error) || props.invalid);

const computedDescribedBy = computed(() => {
  const ids: string[] = [];
  if (props.describedBy) ids.push(props.describedBy);
  if (props.error) ids.push(errorId.value);
  else if (props.helpText) ids.push(helpId.value);
  return ids.length > 0 ? ids.join(' ') : undefined;
});

const radiusClass = computed(() => {
  if (props.rounded === 'full') return 'rounded-full';
  if (props.rounded === 'xl') return 'rounded-xl';
  return 'rounded-2xl';
});

function onInput(event: Event): void {
  emit('update:modelValue', (event.target as HTMLInputElement).value);
}
</script>

<template>
  <div>
    <label
      v-if="label"
      :for="inputId"
      class="mb-1.5 block text-xs font-semibold text-ink-main"
    >
      {{ label }}
      <span v-if="required" class="text-rose-400" aria-hidden="true">*</span>
    </label>

    <div
      class="field flex min-h-[46px] items-center gap-2.5 px-4"
      :class="[
        radiusClass,
        isInvalid ? 'field-error' : '',
        disabled ? 'field-disabled' : '',
      ]"
    >
      <slot name="prefix" />

      <input
        :id="inputId"
        :type="effectiveType"
        :value="modelValue"
        :placeholder="placeholder"
        :aria-label="label ? undefined : ariaLabel"
        :aria-invalid="isInvalid || undefined"
        :aria-describedby="computedDescribedBy"
        :required="required"
        :disabled="disabled"
        :min="min"
        :max="max"
        :step="step"
        :maxlength="maxlength"
        :autocomplete="autocomplete"
        :spellcheck="spellcheck"
        class="min-w-0 flex-1 rounded-[inherit] bg-transparent py-2.5 text-sm text-ink-strong placeholder:text-ink-muted/55"
        :class="[
          mono ? 'font-mono' : '',
          tabular ? 'tabular-nums' : '',
          inputClass,
        ]"
        @input="onInput"
        @blur="emit('blur', $event)"
      />

      <slot name="suffix" />

      <button
        v-if="passwordToggle && type === 'password'"
        type="button"
        :aria-label="showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
        :aria-pressed="showPassword"
        class="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted/75 transition hover:text-gold-text"
        @click="showPassword = !showPassword"
      >
        <EyeOff v-if="showPassword" class="h-4 w-4" aria-hidden="true" />
        <Eye v-else class="h-4 w-4" aria-hidden="true" />
      </button>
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
