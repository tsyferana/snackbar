<script setup lang="ts">
import { computed, ref } from 'vue';
import { Monitor, Plus, ReceiptText, Smartphone, UtensilsCrossed } from 'lucide-vue-next';
import BrandLogo from '@/components/BrandLogo.vue';
import { resolveThemePalette } from '@/composables/useTheme';
import type { BrandingConfig } from '@/types/branding';
import { isLightColor } from '@/utils/colors';
import { computeVATBreakdown, formatPrice } from '@/utils/formatters';

interface Props {
  config: BrandingConfig;
}

const props = defineProps<Props>();

const previewMode = ref<'client' | 'admin'>('client');

const resolved = computed(() => {
  const isPresetLight = isLightColor(props.config.theme.colors.blackDeep);
  return resolveThemePalette(props.config.theme.colors, isPresetLight ? 'light' : 'dark');
});

const brandWords = computed(() => {
  const trimmed = (props.config.name || 'Golden Food').trim();
  const parts = trimmed.split(/\s+/);
  if (parts.length <= 1) {
    return { first: trimmed.toUpperCase(), rest: '' };
  }
  return {
    first: parts[0].toUpperCase(),
    rest: parts.slice(1).join(' ').toUpperCase(),
  };
});

const sampleTotal = 28500;
const sampleVat = computed(() => computeVATBreakdown(sampleTotal, props.config.vatRate));
</script>

<template>
  <div class="surface-raised rounded-2xl p-4 sm:p-5">
    <div class="flex flex-wrap items-center justify-between gap-2 pb-4">
      <div>
        <h2 class="font-display text-xl tracking-wider text-ink-strong">
          APERÇU <span class="text-primary">EN DIRECT</span>
        </h2>
        <p class="text-[11px] text-ink-muted/70">
          Rendu instantané avant enregistrement.
        </p>
      </div>

      <div class="surface-inset inline-flex rounded-xl p-1 text-xs">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition"
          :class="
            previewMode === 'client'
              ? 'btn-3d'
              : 'text-ink-muted hover:text-ink-strong'
          "
          @click="previewMode = 'client'"
        >
          <Smartphone class="h-3.5 w-3.5" aria-hidden="true" />
          <span>Client</span>
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition"
          :class="
            previewMode === 'admin'
              ? 'btn-3d'
              : 'text-ink-muted hover:text-ink-strong'
          "
          @click="previewMode = 'admin'"
        >
          <Monitor class="h-3.5 w-3.5" aria-hidden="true" />
          <span>Admin & Facture</span>
        </button>
      </div>
    </div>

    <!-- Scoped Preview Viewport -->
    <div
      class="surface-inset overflow-hidden rounded-2xl transition-colors duration-300"
      :style="{
        ...resolved.cssVariables,
        backgroundColor: resolved.surfaces.blackDeep,
        color: resolved.surfaces.text,
      }"
    >
      <!-- CLIENT VIEW PREVIEW -->
      <div v-if="previewMode === 'client'" class="space-y-4 p-4">
        <!-- Mini Navbar -->
        <div
          class="flex items-center justify-between rounded-xl px-3 py-2 shadow-raised"
          :style="{
            backgroundColor: resolved.surfaces.blackElevated,
          }"
        >
          <div class="flex min-w-0 items-center gap-2">
            <BrandLogo
              :src="config.logoUrl"
              :alt="config.name"
              size="sm"
              :surface="resolved.effectiveLight ? 'light' : 'dark'"
            />
            <div class="min-w-0">
              <p class="truncate font-display text-sm tracking-wider">
                <span :style="{ color: resolved.surfaces.textStrong }">{{ brandWords.first }}</span>
                <span
                  v-if="brandWords.rest"
                  class="ml-1"
                  :style="{ color: resolved.primaryText }"
                >
                  {{ brandWords.rest }}
                </span>
              </p>
              <p
                v-if="config.tagline"
                class="truncate text-[9px] tracking-widest uppercase opacity-70"
              >
                {{ config.tagline }}
              </p>
            </div>
          </div>

          <span
            class="pill-3d rounded-lg px-2.5 py-1 text-[10px] font-bold"
            :style="{
              backgroundColor: resolved.primaryVivid,
              color: resolved.onPrimary,
            }"
          >
            Table 04
          </span>
        </div>

        <!-- Mini Hero Card -->
        <div
          class="relative overflow-hidden rounded-xl p-4 text-center shadow-raised"
          :style="{
            backgroundColor: resolved.surfaces.blackSecondary,
          }"
        >
          <span
            class="pill-3d inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[9px] font-semibold tracking-widest uppercase"
            :style="{
              backgroundColor: resolved.surfaces.blackElevated,
              color: resolved.primaryText,
            }"
          >
            <UtensilsCrossed class="h-2.5 w-2.5" aria-hidden="true" />
            {{ config.badgeText || "L'EXCELLENCE À VOTRE TABLE" }}
          </span>

          <h3 class="mt-2 font-display text-2xl tracking-wider">
            <span :style="{ color: resolved.surfaces.textStrong }">
              {{ config.heroTitleLine1 || brandWords.first }}
            </span>
            <span
              v-if="config.heroTitleLine2"
              class="ml-1.5"
              :style="{ color: resolved.primary }"
            >
              {{ config.heroTitleLine2 }}
            </span>
          </h3>

          <p class="mx-auto mt-1 max-w-xs text-[11px] leading-relaxed opacity-80">
            {{ config.heroSubtitle }}
          </p>

          <div class="mt-3 flex justify-center">
            <span
              class="pill-3d inline-flex items-center rounded-lg px-3.5 py-1.5 text-[11px] font-bold"
              :style="{
                backgroundColor: resolved.primaryVivid,
                color: resolved.onPrimary,
              }"
            >
              Choisir ma table & commander
            </span>
          </div>
        </div>

        <!-- Mini Product Card + Functional Status -->
        <div
          class="flex items-center justify-between gap-3 rounded-xl p-3 shadow-floating"
          :style="{
            backgroundColor: resolved.surfaces.blackElevated,
          }"
        >
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span
                class="text-[10px] font-semibold uppercase"
                :style="{ color: resolved.primaryText }"
              >
                Burgers
              </span>
              <!-- Functional status colors stay invariant across themes -->
              <span
                class="pill-3d rounded-full bg-amber-500/15 px-2 py-0.5 text-[9px] font-semibold text-amber-400"
              >
                En cuisine
              </span>
            </div>
            <p
              class="mt-0.5 truncate text-xs font-semibold"
              :style="{ color: resolved.surfaces.textStrong }"
            >
              Burger Signature Truffe
            </p>
            <p class="mt-0.5 text-xs font-bold tabular-nums" :style="{ color: resolved.primaryText }">
              {{ formatPrice(sampleTotal, config.currency) }}
            </p>
          </div>

          <span
            class="pill-3d inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold"
            :style="{
              backgroundColor: resolved.primaryVivid,
              color: resolved.onPrimary,
            }"
          >
            <Plus class="h-3 w-3" aria-hidden="true" />
            Ajouter
          </span>
        </div>
      </div>

      <!-- ADMIN & INVOICE PREVIEW -->
      <div v-else class="space-y-4 p-4">
        <!-- Mini Admin KPI Strip -->
        <div class="grid grid-cols-2 gap-3">
          <div
            class="rounded-xl p-3 shadow-floating"
            :style="{
              backgroundColor: resolved.surfaces.blackElevated,
            }"
          >
            <p class="text-[10px] opacity-70">Chiffre du jour</p>
            <p
              class="mt-1 font-display text-xl tracking-wide tabular-nums"
              :style="{ color: resolved.primaryText }"
            >
              {{ formatPrice(485000, config.currency) }}
            </p>
          </div>
          <div
            class="rounded-xl p-3 shadow-floating"
            :style="{
              backgroundColor: resolved.surfaces.blackElevated,
            }"
          >
            <p class="text-[10px] opacity-70">Statut caisse</p>
            <span
              class="pill-3d mt-1.5 inline-flex rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400"
            >
              PAYÉE (Invariant)
            </span>
          </div>
        </div>

        <!-- Mini Thermal Receipt Preview -->
        <div class="overflow-hidden rounded-xl bg-white text-[#141414] shadow-floating">
          <div
            class="flex items-center gap-2.5 px-3.5 py-2.5"
            :style="{
              backgroundColor: '#111111',
              boxShadow: `inset 0 -2px 0 ${resolved.primary}`,
            }"
          >
            <BrandLogo :src="config.invoiceLogoUrl || config.logoUrl" :alt="config.name" size="sm" />
            <div class="min-w-0">
              <p
                class="truncate font-display text-sm tracking-wider"
                :style="{ color: resolved.primaryVivid }"
              >
                {{ (config.name || 'Golden Food').toUpperCase() }}
              </p>
              <p class="truncate text-[9px] text-[#F5E6D3]/85">
                {{ config.tagline || 'Restaurant' }}
              </p>
            </div>
          </div>

          <div class="space-y-2 p-3 text-[11px]">
            <div class="flex items-center justify-between text-[10px] text-neutral-600">
              <span class="flex items-center gap-1 font-bold text-neutral-900">
                <ReceiptText class="h-3 w-3" aria-hidden="true" />
                FACTURE GF-0101
              </span>
              <span>Table 04</span>
            </div>

            <div class="flex justify-between py-1.5 shadow-[inset_0_1px_0_rgba(0,0,0,0.08),inset_0_-1px_0_rgba(0,0,0,0.08)]">
              <span>1× Burger Signature</span>
              <span class="font-semibold tabular-nums">
                {{ formatPrice(sampleTotal, config.currency) }}
              </span>
            </div>

            <div class="space-y-0.5 text-[10px] text-neutral-600 tabular-nums">
              <div class="flex justify-between">
                <span>HT</span>
                <span>{{ formatPrice(sampleVat.totalHT, config.currency) }}</span>
              </div>
              <div class="flex justify-between">
                <span>TVA ({{ Math.round((config.vatRate ?? 0.2) * 100) }}%)</span>
                <span>{{ formatPrice(sampleVat.vatAmount, config.currency) }}</span>
              </div>
              <div class="flex justify-between pt-0.5 text-xs font-bold text-neutral-900">
                <span>TOTAL TTC</span>
                <span>{{ formatPrice(sampleVat.totalTTC, config.currency) }}</span>
              </div>
            </div>

            <div class="pt-1 text-center text-[10px] text-neutral-600">
              <p v-if="config.address" class="truncate">{{ config.address }}</p>
              <p v-if="config.phone">Tél : {{ config.phone }}</p>
              <p class="mt-1 font-bold text-neutral-900">
                {{ config.thankYouMessage || 'Merci de votre visite' }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
