<script setup lang="ts">
import { computed } from 'vue';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'vue-chartjs';
import { resolveThemePalette } from '@/composables/useTheme';
import { useBrandingStore } from '@/stores/branding.store';
import { useUiStore } from '@/stores/ui.store';

ChartJS.register(
  Title,
  Tooltip,
  Legend,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  CategoryScale,
  LinearScale,
  Filler,
);

const props = withDefaults(
  defineProps<{
    type: 'bar' | 'line' | 'doughnut';
    labels: string[];
    values: number[];
    datasetLabel?: string;
    colors?: string[];
  }>(),
  {
    datasetLabel: 'Valeur',
    colors: undefined,
  },
);

const ui = useUiStore();
const brandingStore = useBrandingStore();
const isLight = computed(() => ui.theme === 'light');
const palette = computed(() =>
  resolveThemePalette(brandingStore.activeConfig.theme.colors, ui.theme),
);

const doughnutColors = computed(
  () =>
    props.colors ?? [
      palette.value.primaryVivid,
      palette.value.primaryLight,
      palette.value.accentOrange,
      '#38BDF8',
      '#10B981',
      '#F43F5E',
    ],
);

const chartData = computed<ChartData<'bar' | 'line' | 'doughnut'>>(() => {
  if (props.type === 'doughnut') {
    return {
      labels: props.labels,
      datasets: [
        {
          label: props.datasetLabel,
          data: props.values,
          backgroundColor: doughnutColors.value,
          borderColor: palette.value.surfaces.blackElevated,
          borderWidth: 2,
        },
      ],
    };
  }

  if (props.type === 'line') {
    return {
      labels: props.labels,
      datasets: [
        {
          label: props.datasetLabel,
          data: props.values,
          borderColor: palette.value.primaryText,
          backgroundColor: `${palette.value.primaryVivid}2A`,
          pointBackgroundColor: palette.value.primaryLight,
          pointBorderColor: palette.value.surfaces.blackDeep,
          pointRadius: 4,
          fill: true,
          tension: 0.35,
        },
      ],
    };
  }

  return {
    labels: props.labels,
    datasets: [
      {
        label: props.datasetLabel,
        data: props.values,
        backgroundColor: `${palette.value.primaryVivid}CC`,
        borderColor: palette.value.primaryText,
        borderWidth: 1,
        borderRadius: 8,
      },
    ],
  };
});

const baseOptions = computed<ChartOptions<'bar' | 'line' | 'doughnut'>>(() => {
  const tickColor = palette.value.surfaces.textMuted;
  const gridColor = isLight.value ? 'rgba(28, 23, 18, 0.08)' : 'rgba(255, 255, 255, 0.06)';

  if (props.type === 'doughnut') {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: tickColor,
            padding: 14,
            font: { family: '"DM Sans", sans-serif', size: 12 },
          },
        },
      },
    };
  }

  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
    },
    scales: {
      x: {
        ticks: { color: tickColor, font: { size: 11 } },
        grid: { color: gridColor },
      },
      y: {
        beginAtZero: true,
        ticks: { color: tickColor, font: { size: 11 } },
        grid: { color: gridColor },
      },
    },
  };
});
</script>

<template>
  <div class="relative h-64 w-full">
    <Bar
      v-if="type === 'bar'"
      :data="(chartData as ChartData<'bar'>)"
      :options="(baseOptions as ChartOptions<'bar'>)"
    />
    <Line
      v-else-if="type === 'line'"
      :data="(chartData as ChartData<'line'>)"
      :options="(baseOptions as ChartOptions<'line'>)"
    />
    <Doughnut
      v-else
      :data="(chartData as ChartData<'doughnut'>)"
      :options="(baseOptions as ChartOptions<'doughnut'>)"
    />
  </div>
</template>
