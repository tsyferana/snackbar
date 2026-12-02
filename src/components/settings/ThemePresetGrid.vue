<script setup lang="ts">
import ThemePresetCard from '@/components/settings/ThemePresetCard.vue';
import type { ThemePreset } from '@/types/branding';
import { THEME_PRESETS } from '@/utils/themePresets';

interface Props {
  activeThemeId: string;
}

defineProps<Props>();

const emit = defineEmits<{
  select: [preset: ThemePreset];
}>();
</script>

<template>
  <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
    <ThemePresetCard
      v-for="preset in THEME_PRESETS"
      :key="preset.id"
      :preset="preset"
      :active="activeThemeId === preset.id"
      @select="emit('select', $event)"
    />
  </div>
</template>
