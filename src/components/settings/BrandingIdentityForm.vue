<script setup lang="ts">
import { computed } from 'vue';
import { AlertCircle } from 'lucide-vue-next';
import BaseInput from '@/components/ui/BaseInput.vue';
import BaseTextarea from '@/components/ui/BaseTextarea.vue';
import type { BrandingConfig } from '@/types/branding';

interface Props {
  modelValue: BrandingConfig;
  errors: Record<string, string>;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  'update:modelValue': [value: BrandingConfig];
}>();

const CURRENCY_SUGGESTIONS = ['Ar', '€', '$', 'CHF', 'FCFA', '£'];

const vatPercent = computed(() => Math.round((props.modelValue.vatRate ?? 0.2) * 1000) / 10);

function patch<K extends keyof BrandingConfig>(key: K, value: BrandingConfig[K]): void {
  emit('update:modelValue', {
    ...props.modelValue,
    [key]: value,
  });
}

function handleVatInput(val: string): void {
  const raw = Number(val);
  if (!Number.isFinite(raw)) return;
  const clamped = Math.max(0, Math.min(100, raw));
  patch('vatRate', Math.round(clamped * 100) / 10000);
}
</script>

<template>
  <div class="space-y-6">
    <!-- Identité principale -->
    <div class="surface-raised rounded-2xl p-5 sm:p-6">
      <h2 class="font-display text-2xl tracking-wider text-ink-strong">
        IDENTITÉ DE <span class="text-primary">L’ÉTABLISSEMENT</span>
      </h2>
      <p class="mt-1 text-xs text-ink-muted/75">
        Ces informations s’affichent dans la barre de navigation, le pied de page, les titres d’onglet et les factures PDF.
      </p>

      <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <BaseInput
            id="brand-name"
            :model-value="modelValue.name"
            label="Nom de l’établissement"
            required
            :maxlength="40"
            placeholder="Golden Food"
            :invalid="Boolean(errors.name)"
            described-by="brand-name-help"
            @update:model-value="patch('name', $event)"
          />
          <div id="brand-name-help" class="mt-1 flex items-center justify-between text-[11px]">
            <span
              v-if="errors.name"
              class="flex items-center gap-1 text-rose-300 light:text-rose-700"
            >
              <AlertCircle class="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{{ errors.name }}</span>
            </span>
            <span v-else class="text-ink-muted/55">2 à 40 caractères</span>
            <span class="text-ink-muted/55 tabular-nums">{{ modelValue.name.length }}/40</span>
          </div>
        </div>

        <div>
          <BaseInput
            id="brand-tagline"
            :model-value="modelValue.tagline"
            label="Slogan / Tagline"
            :maxlength="60"
            placeholder="Restaurant Premium"
            @update:model-value="patch('tagline', $event)"
          />
          <p class="mt-1 text-right text-[11px] text-ink-muted/55 tabular-nums">
            {{ modelValue.tagline.length }}/60
          </p>
        </div>

        <div class="sm:col-span-2">
          <BaseInput
            id="brand-badge"
            :model-value="modelValue.badgeText"
            label="Badge d’accroche (Hero)"
            :maxlength="55"
            placeholder="L'EXCELLENCE À VOTRE TABLE"
            @update:model-value="patch('badgeText', $event)"
          />
        </div>

        <div>
          <BaseInput
            id="brand-hero-1"
            :model-value="modelValue.heroTitleLine1"
            label="Titre Hero — Ligne 1 (blanc)"
            :maxlength="24"
            placeholder="GOLDEN"
            @update:model-value="patch('heroTitleLine1', $event)"
          />
        </div>

        <div>
          <BaseInput
            id="brand-hero-2"
            :model-value="modelValue.heroTitleLine2"
            label="Titre Hero — Ligne 2 (couleur principale)"
            :maxlength="24"
            placeholder="SNACK"
            @update:model-value="patch('heroTitleLine2', $event)"
          />
        </div>

        <div class="sm:col-span-2">
          <BaseTextarea
            id="brand-subtitle"
            :model-value="modelValue.heroSubtitle"
            label="Sous-titre d’accueil"
            :rows="2"
            :maxlength="180"
            placeholder="Une fusion audacieuse entre rapidité et gastronomie..."
            :invalid="Boolean(errors.heroSubtitle)"
            described-by="brand-subtitle-help"
            @update:model-value="patch('heroSubtitle', $event)"
          />
          <div id="brand-subtitle-help" class="mt-1 flex items-center justify-between text-[11px]">
            <span
              v-if="errors.heroSubtitle"
              class="flex items-center gap-1 text-rose-300 light:text-rose-700"
            >
              <AlertCircle class="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{{ errors.heroSubtitle }}</span>
            </span>
            <span v-else class="text-ink-muted/55">Affiché sous le titre principal</span>
            <span class="text-ink-muted/55 tabular-nums">
              {{ modelValue.heroSubtitle.length }}/180
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Coordonnées & Facturation -->
    <div class="surface-raised rounded-2xl p-5 sm:p-6">
      <h2 class="font-display text-2xl tracking-wider text-ink-strong">
        COORDONNÉES & <span class="text-primary">FACTURATION</span>
      </h2>
      <p class="mt-1 text-xs text-ink-muted/75">
        Apparaissent dans le pied de page du site et sur chaque facture client générée.
      </p>

      <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="sm:col-span-2">
          <BaseInput
            id="brand-address"
            :model-value="modelValue.address"
            label="Adresse complète"
            :maxlength="140"
            placeholder="Avenue de l’Indépendance, Antananarivo 101"
            @update:model-value="patch('address', $event)"
          />
        </div>

        <div>
          <BaseInput
            id="brand-phone"
            :model-value="modelValue.phone"
            label="Téléphone"
            type="tel"
            :maxlength="32"
            placeholder="+261 34 88 450 12"
            @update:model-value="patch('phone', $event)"
          />
        </div>

        <div>
          <BaseInput
            id="brand-email"
            :model-value="modelValue.email"
            label="E-mail de contact"
            type="email"
            :maxlength="80"
            placeholder="service@goldenfood.mg"
            :error="errors.email ?? null"
            @update:model-value="patch('email', $event)"
          />
        </div>

        <div class="sm:col-span-2">
          <BaseInput
            id="brand-hours"
            :model-value="modelValue.hours"
            label="Horaires d’ouverture"
            :maxlength="80"
            placeholder="Ouvert tous les jours · 10h00 – 23h30"
            @update:model-value="patch('hours', $event)"
          />
        </div>

        <div>
          <BaseInput
            id="brand-currency"
            :model-value="modelValue.currency"
            label="Devise affichée"
            :maxlength="8"
            placeholder="Ar"
            @update:model-value="patch('currency', $event)"
          />
          <div class="mt-2.5 flex flex-wrap gap-2">
            <button
              v-for="curr in CURRENCY_SUGGESTIONS"
              :key="curr"
              type="button"
              class="rounded-lg px-2.5 py-1 text-[11px] font-semibold transition"
              :class="
                modelValue.currency === curr
                  ? 'bg-primary-vivid text-on-primary shadow-active3d'
                  : 'btn-3d-secondary text-ink-muted/85'
              "
              @click="patch('currency', curr)"
            >
              {{ curr }}
            </button>
          </div>
        </div>

        <div>
          <BaseInput
            id="brand-vat"
            :model-value="vatPercent"
            label="Taux de TVA (%)"
            type="number"
            min="0"
            max="100"
            step="0.5"
            tabular
            help-text="Appliqué au calcul HT / TVA sur le panier et les factures PDF."
            @update:model-value="handleVatInput"
          />
        </div>

        <div class="sm:col-span-2">
          <BaseInput
            id="brand-thanks"
            :model-value="modelValue.thankYouMessage"
            label="Message de remerciement sur facture"
            :maxlength="80"
            placeholder="Merci de votre visite"
            @update:model-value="patch('thankYouMessage', $event)"
          />
        </div>
      </div>
    </div>
  </div>
</template>
