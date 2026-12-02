<script setup lang="ts">
import { computed } from 'vue';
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

function handleVatInput(event: Event): void {
  const raw = Number((event.target as HTMLInputElement).value);
  if (!Number.isFinite(raw)) return;
  const clamped = Math.max(0, Math.min(100, raw));
  patch('vatRate', Math.round(clamped * 100) / 10000);
}
</script>

<template>
  <div class="space-y-6">
    <!-- Identité principale -->
    <div class="rounded-2xl border border-primary/25 bg-surface-card p-5 sm:p-6 light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]">
      <h2 class="font-display text-2xl tracking-wider text-ink-strong">
        IDENTITÉ DE <span class="text-primary">L’ÉTABLISSEMENT</span>
      </h2>
      <p class="mt-1 text-xs text-ink-muted/75">
        Ces informations s’affichent dans la barre de navigation, le pied de page, les titres d’onglet et les factures PDF.
      </p>

      <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label for="brand-name" class="block text-xs font-semibold text-ink-main">
            Nom de l’établissement <span class="text-rose-400">*</span>
          </label>
          <input
            id="brand-name"
            :value="modelValue.name"
            type="text"
            maxlength="40"
            placeholder="Golden Food"
            class="mt-1.5 min-h-[44px] w-full rounded-xl border bg-surface-elevated px-3.5 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:outline-none"
            :class="
              errors.name
                ? 'border-rose-500 focus:border-rose-400'
                : 'border-line-strong focus:border-primary-vivid'
            "
            @input="patch('name', ($event.target as HTMLInputElement).value)"
          />
          <div class="mt-1 flex items-center justify-between text-[11px]">
            <span v-if="errors.name" class="text-rose-300 light:text-rose-700">
              {{ errors.name }}
            </span>
            <span v-else class="text-ink-muted/55">2 à 40 caractères</span>
            <span class="text-ink-muted/55 tabular-nums">{{ modelValue.name.length }}/40</span>
          </div>
        </div>

        <div>
          <label for="brand-tagline" class="block text-xs font-semibold text-ink-main">
            Slogan / Tagline
          </label>
          <input
            id="brand-tagline"
            :value="modelValue.tagline"
            type="text"
            maxlength="60"
            placeholder="Restaurant Premium"
            class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
            @input="patch('tagline', ($event.target as HTMLInputElement).value)"
          />
          <p class="mt-1 text-right text-[11px] text-ink-muted/55 tabular-nums">
            {{ modelValue.tagline.length }}/60
          </p>
        </div>

        <div class="sm:col-span-2">
          <label for="brand-badge" class="block text-xs font-semibold text-ink-main">
            Badge d’accroche (Hero)
          </label>
          <input
            id="brand-badge"
            :value="modelValue.badgeText"
            type="text"
            maxlength="55"
            placeholder="L'EXCELLENCE À VOTRE TABLE"
            class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
            @input="patch('badgeText', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div>
          <label for="brand-hero-1" class="block text-xs font-semibold text-ink-main">
            Titre Hero — Ligne 1 (blanc)
          </label>
          <input
            id="brand-hero-1"
            :value="modelValue.heroTitleLine1"
            type="text"
            maxlength="24"
            placeholder="GOLDEN"
            class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
            @input="patch('heroTitleLine1', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div>
          <label for="brand-hero-2" class="block text-xs font-semibold text-ink-main">
            Titre Hero — Ligne 2 (couleur principale)
          </label>
          <input
            id="brand-hero-2"
            :value="modelValue.heroTitleLine2"
            type="text"
            maxlength="24"
            placeholder="SNACK"
            class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
            @input="patch('heroTitleLine2', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div class="sm:col-span-2">
          <label for="brand-subtitle" class="block text-xs font-semibold text-ink-main">
            Sous-titre d’accueil
          </label>
          <textarea
            id="brand-subtitle"
            :value="modelValue.heroSubtitle"
            rows="2"
            maxlength="180"
            placeholder="Une fusion audacieuse entre rapidité et gastronomie..."
            class="mt-1.5 w-full rounded-xl border border-line-strong bg-surface-elevated p-3 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
            @input="patch('heroSubtitle', ($event.target as HTMLTextAreaElement).value)"
          />
          <div class="mt-1 flex items-center justify-between text-[11px]">
            <span v-if="errors.heroSubtitle" class="text-rose-300 light:text-rose-700">
              {{ errors.heroSubtitle }}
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
    <div class="rounded-2xl border border-primary/25 bg-surface-card p-5 sm:p-6 light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]">
      <h2 class="font-display text-2xl tracking-wider text-ink-strong">
        COORDONNÉES & <span class="text-primary">FACTURATION</span>
      </h2>
      <p class="mt-1 text-xs text-ink-muted/75">
        Apparaissent dans le pied de page du site et sur chaque facture client générée.
      </p>

      <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="sm:col-span-2">
          <label for="brand-address" class="block text-xs font-semibold text-ink-main">
            Adresse complète
          </label>
          <input
            id="brand-address"
            :value="modelValue.address"
            type="text"
            maxlength="140"
            placeholder="Avenue de l’Indépendance, Antananarivo 101"
            class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
            @input="patch('address', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div>
          <label for="brand-phone" class="block text-xs font-semibold text-ink-main">
            Téléphone
          </label>
          <input
            id="brand-phone"
            :value="modelValue.phone"
            type="tel"
            maxlength="32"
            placeholder="+261 34 88 450 12"
            class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
            @input="patch('phone', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div>
          <label for="brand-email" class="block text-xs font-semibold text-ink-main">
            E-mail de contact
          </label>
          <input
            id="brand-email"
            :value="modelValue.email"
            type="email"
            maxlength="80"
            placeholder="service@goldenfood.mg"
            class="mt-1.5 min-h-[44px] w-full rounded-xl border bg-surface-elevated px-3.5 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:outline-none"
            :class="
              errors.email
                ? 'border-rose-500 focus:border-rose-400'
                : 'border-line-strong focus:border-primary-vivid'
            "
            @input="patch('email', ($event.target as HTMLInputElement).value)"
          />
          <p v-if="errors.email" class="mt-1 text-[11px] text-rose-300 light:text-rose-700">
            {{ errors.email }}
          </p>
        </div>

        <div class="sm:col-span-2">
          <label for="brand-hours" class="block text-xs font-semibold text-ink-main">
            Horaires d’ouverture
          </label>
          <input
            id="brand-hours"
            :value="modelValue.hours"
            type="text"
            maxlength="80"
            placeholder="Ouvert tous les jours · 10h00 – 23h30"
            class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
            @input="patch('hours', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div>
          <label for="brand-currency" class="block text-xs font-semibold text-ink-main">
            Devise affichée
          </label>
          <input
            id="brand-currency"
            :value="modelValue.currency"
            type="text"
            maxlength="8"
            placeholder="Ar"
            class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong focus:border-primary-vivid focus:outline-none"
            @input="patch('currency', ($event.target as HTMLInputElement).value)"
          />
          <div class="mt-2 flex flex-wrap gap-1.5">
            <button
              v-for="curr in CURRENCY_SUGGESTIONS"
              :key="curr"
              type="button"
              class="rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition"
              :class="
                modelValue.currency === curr
                  ? 'border-primary bg-primary/20 text-gold-text'
                  : 'border-line-subtle bg-surface-elevated text-ink-muted/80 hover:border-primary/40'
              "
              @click="patch('currency', curr)"
            >
              {{ curr }}
            </button>
          </div>
        </div>

        <div>
          <label for="brand-vat" class="block text-xs font-semibold text-ink-main">
            Taux de TVA (%)
          </label>
          <input
            id="brand-vat"
            :value="vatPercent"
            type="number"
            min="0"
            max="100"
            step="0.5"
            class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong tabular-nums focus:border-primary-vivid focus:outline-none"
            @input="handleVatInput"
          />
          <p class="mt-1 text-[11px] text-ink-muted/60">
            Appliqué au calcul HT / TVA sur le panier et les factures PDF.
          </p>
        </div>

        <div class="sm:col-span-2">
          <label for="brand-thanks" class="block text-xs font-semibold text-ink-main">
            Message de remerciement sur facture
          </label>
          <input
            id="brand-thanks"
            :value="modelValue.thankYouMessage"
            type="text"
            maxlength="80"
            placeholder="Merci de votre visite"
            class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
            @input="patch('thankYouMessage', ($event.target as HTMLInputElement).value)"
          />
        </div>
      </div>
    </div>
  </div>
</template>
