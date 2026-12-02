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
    class="card-3d-hover group relative isolate flex flex-col rounded-2xl p-3.5 text-left"
    :class="
      active
        ? 'bg-surface-card shadow-active3d'
        : 'surface-floating'
    "
    @click="emit('select', preset)"
  >
    <!-- Mini Surface & Color Swatch (Inset) -->
    <div
      class="flex h-14 w-full items-center justify-between rounded-xl px-3 shadow-inset3d"
      :style="{ backgroundColor: preset.colors.blackDeep }"
    >
      <div
        class="flex h-8 items-center gap-1.5 rounded-lg px-2 shadow-raised"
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
        class="pill-3d flex h-6 w-6 items-center justify-center rounded-full"
        :style="{
          backgroundColor: preset.colors.primaryVivid,
          color: preset.isLight ? '#FFFFFF' : '#0A0A0A',
        }"
      >
        <Check class="h-3.5 w-3.5" aria-hidden="true" />
      </span>
      <span
        v-else-if="preset.isLight"
        class="pill-3d flex h-6 w-6 items-center justify-center rounded-full bg-amber-500/20 text-amber-700"
      >
        <Sun class="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    </div>

    <div class="mt-3 flex items-center justify-between gap-2">
      <p class="text-xs font-bold text-ink-strong">{{ preset.name }}</p>
      <span
        v-if="preset.id === 'golden-classic'"
        class="pill-3d rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-gold-text"
      >
        Défaut
      </span>
    </div>
    <p class="mt-0.5 line-clamp-2 text-[11px] leading-snug text-ink-muted/70">
      {{ preset.description }}
    </p>
  </button>
</template>
