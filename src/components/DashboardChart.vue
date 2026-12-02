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
    colors: () => ['#D4AF37', '#E8C04A', '#D98C4A', '#38BDF8', '#10B981', '#F43F5E'],
  },
);

const chartData = computed<ChartData<'bar' | 'line' | 'doughnut'>>(() => {
  if (props.type === 'doughnut') {
    return {
      labels: props.labels,
      datasets: [
        {
          label: props.datasetLabel,
          data: props.values,
          backgroundColor: props.colors,
          borderColor: '#111111',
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
          borderColor: '#D4AF37',
          backgroundColor: 'rgba(212, 175, 55, 0.16)',
          pointBackgroundColor: '#E8C04A',
          pointBorderColor: '#0A0A0A',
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
        backgroundColor: 'rgba(212, 175, 55, 0.78)',
        borderColor: '#E8C04A',
        borderWidth: 1,
        borderRadius: 8,
      },
    ],
  };
});

const baseOptions = computed<ChartOptions<'bar' | 'line' | 'doughnut'>>(() => {
  if (props.type === 'doughnut') {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: '#E8E6E4',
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
        ticks: { color: '#E8E6E4', font: { size: 11 } },
        grid: { color: 'rgba(255,255,255,0.06)' },
      },
      y: {
        beginAtZero: true,
        ticks: { color: '#E8E6E4', font: { size: 11 } },
        grid: { color: 'rgba(255,255,255,0.06)' },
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
