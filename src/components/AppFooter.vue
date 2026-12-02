<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import BrandLogo from '@/components/BrandLogo.vue';
import { useBranding } from '@/composables/useBranding';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { DEFAULT_BRANDING } from '@/utils/themePresets';

const auth = useAuthStore();
const ui = useUiStore();
const { activeConfig, logoSrc } = useBranding();
const currentYear = new Date().getFullYear();

const splitTitle = computed(() => {
  if (activeConfig.value.name === DEFAULT_BRANDING.name) {
    return {
      first: activeConfig.value.heroTitleLine1 || 'GOLDEN',
      second: activeConfig.value.heroTitleLine2 || 'SNACK',
    };
  }
  const parts = activeConfig.value.name.trim().split(/\s+/);
  if (parts.length <= 1) {
    return { first: parts[0] || activeConfig.value.name, second: '' };
  }
  const second = parts.pop() ?? '';
  return { first: parts.join(' '), second };
});

const vatPercentage = computed(() => Math.round((activeConfig.value.vatRate ?? 0.2) * 100));
</script>

<template>
  <footer
    class="bg-surface-section text-ink-muted shadow-[inset_0_1px_0_rgb(var(--shadow-light)/0.05),0_-10px_28px_rgb(var(--shadow-dark)/0.25)] transition-colors duration-300"
  >
    <div class="w-full px-4 py-12 sm:px-8 lg:px-12">
      <div class="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-12">
        <div>
          <div class="flex items-center gap-3">
            <BrandLogo :src="logoSrc" :alt="activeConfig.name" size="md" />
            <div>
              <p class="font-display text-2xl tracking-[0.08em]">
                <span class="text-ink-strong">{{ splitTitle.first }}</span>
                <span v-if="splitTitle.second" class="ml-1.5 text-primary">{{ splitTitle.second }}</span>
              </p>
              <p class="text-xs tracking-widest text-gold-text/85 uppercase">
                {{ activeConfig.tagline || activeConfig.name }}
              </p>
            </div>
          </div>
          <p class="mt-4 max-w-sm text-sm leading-relaxed text-ink-muted/75">
            {{ activeConfig.heroSubtitle }}
          </p>
        </div>

        <div>
          <h3 class="font-display text-lg tracking-wider text-gold-text">Coordonnées</h3>
          <ul class="mt-3 space-y-2 text-sm text-ink-muted/80">
            <li v-if="activeConfig.address">{{ activeConfig.address }}</li>
            <li v-if="activeConfig.phone">Tél : {{ activeConfig.phone }}</li>
            <li v-if="activeConfig.email">E-mail : {{ activeConfig.email }}</li>
            <li v-if="activeConfig.hours">{{ activeConfig.hours }}</li>
          </ul>
        </div>

        <div>
          <h3 class="font-display text-lg tracking-wider text-gold-text">Navigation</h3>
          <ul class="mt-3 space-y-2 text-sm">
            <li>
              <RouterLink to="/" class="rounded text-ink-muted/80 transition hover:text-gold-text">
                Accueil
              </RouterLink>
            </li>
            <li>
              <button
                type="button"
                class="rounded text-ink-muted/80 transition hover:text-gold-text"
                @click="ui.openTableModal()"
              >
                Sélectionner une table
              </button>
            </li>
            <li v-if="auth.isClient">
              <RouterLink to="/menu" class="rounded text-ink-muted/80 transition hover:text-gold-text">
                Consulter la carte
              </RouterLink>
            </li>
            <li>
              <RouterLink
                :to="auth.isStaff ? '/admin/dashboard' : '/login'"
                class="rounded text-ink-muted/80 transition hover:text-gold-text"
              >
                {{ auth.isStaff ? 'Espace administration' : 'Accès équipe & cuisine' }}
              </RouterLink>
            </li>
          </ul>
        </div>
      </div>

      <div
        class="mt-10 flex flex-col items-center justify-between gap-3 pt-6 text-xs text-ink-muted/65 shadow-[inset_0_1px_0_rgb(var(--shadow-light)/0.05)] sm:flex-row"
      >
        <p>© {{ currentYear }} {{ activeConfig.name }}. Tous droits réservés.</p>
        <p>
          TVA {{ vatPercentage }} % incluse sur l’ensemble des tarifs affichés ({{
            activeConfig.currency
          }}).
        </p>
      </div>
    </div>
  </footer>
</template>
