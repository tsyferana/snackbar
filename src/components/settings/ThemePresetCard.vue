<script setup lang="ts">
import { Check, Sun } from 'lucide-vue-next';
import type { ThemePreset } from '@/types/branding';

interface Props {
  preset: ThemePreset;
  active: boolean;
}

defineProps<Props>();

const emit = defineEmits<{
  select: [preset: ThemePreset];
}>();
</script>

<template>
  <button
    type="button"
    class="group relative flex flex-col rounded-2xl border p-3.5 text-left transition hover:-translate-y-0.5"
    :class="
      active
        ? 'border-primary-vivid bg-primary/12 shadow-[0_0_0_2px_rgb(var(--color-primary-vivid)/0.25)]'
        : 'border-line-strong bg-surface-elevated/70 hover:border-primary/45'
    "
    @click="emit('select', preset)"
  >
    <!-- Mini Surface & Color Swatch -->
    <div
      class="flex h-14 w-full items-center justify-between rounded-xl border border-white/10 px-3"
      :style="{ backgroundColor: preset.colors.blackDeep }"
    >
      <div
        class="flex h-8 items-center gap-1.5 rounded-lg px-2"
        :style="{ backgroundColor: preset.colors.blackElevated }"
      >
        <span
          class="h-3.5 w-3.5 rounded-full"
          :style="{ backgroundColor: preset.colors.primary }"
        />
        <span
          class="h-3.5 w-3.5 rounded-full"
          :style="{ backgroundColor: preset.colors.primaryVivid }"
        />
        <span
          class="h-3.5 w-3.5 rounded-full"
          :style="{ backgroundColor: preset.colors.primaryLight }"
        />
      </div>

      <span
        v-if="active"
        class="flex h-6 w-6 items-center justify-center rounded-full"
        :style="{
          backgroundColor: preset.colors.primaryVivid,
          color: preset.isLight ? '#FFFFFF' : '#0A0A0A',
        }"
      >
        <Check class="h-3.5 w-3.5" aria-hidden="true" />
      </span>
      <span
        v-else-if="preset.isLight"
        class="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500/20 text-amber-700"
      >
        <Sun class="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    </div>

    <div class="mt-2.5 flex items-center justify-between gap-2">
      <p class="text-xs font-bold text-ink-strong">{{ preset.name }}</p>
      <span
        v-if="preset.id === 'golden-classic'"
        class="rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-gold-text"
      >
        Défaut
      </span>
    </div>
    <p class="mt-0.5 line-clamp-2 text-[11px] leading-snug text-ink-muted/70">
      {{ preset.description }}
    </p>
  </button>
</template>
