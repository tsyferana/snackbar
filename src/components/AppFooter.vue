<script setup lang="ts">
import { RouterLink } from 'vue-router';
import { UtensilsCrossed } from 'lucide-vue-next';
import { GOLDEN_RESTAURANT } from '@/utils/constants';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';

const auth = useAuthStore();
const ui = useUiStore();
const currentYear = new Date().getFullYear();
</script>

<template>
  <footer class="border-t border-[#C9A227]/20 bg-surface-section text-ink-muted transition-colors duration-200">
    <div class="w-full px-4 py-12 sm:px-8 lg:px-12">
      <div class="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-12">
        <div>
          <div class="flex items-center gap-3">
            <span
              class="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#E8C04A] to-[#C9A227] text-[#0A0A0A]"
            >
              <UtensilsCrossed class="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p class="font-display text-2xl tracking-[0.08em]">
                <span class="text-ink-strong">{{ GOLDEN_RESTAURANT.brandFirst }}</span>
                <span class="ml-1.5 text-[#C9A227]">{{ GOLDEN_RESTAURANT.brandSecond }}</span>
              </p>
              <p class="text-xs tracking-widest text-gold-text/85 uppercase">
                {{ GOLDEN_RESTAURANT.legalName }}
              </p>
            </div>
          </div>
          <p class="mt-4 max-w-sm text-sm leading-relaxed text-ink-muted/75">
            Une cuisine snack-bar gastronomique servie à votre table, alliant produits frais, cuisson
            minute et facturation numérique instantanée.
          </p>
        </div>

        <div>
          <h3 class="font-display text-lg tracking-wider text-gold-text">Coordonnées</h3>
          <ul class="mt-3 space-y-2 text-sm text-ink-muted/80">
            <li>{{ GOLDEN_RESTAURANT.address }}</li>
            <li>Tél : {{ GOLDEN_RESTAURANT.phone }}</li>
            <li>E-mail : {{ GOLDEN_RESTAURANT.email }}</li>
            <li>Ouvert tous les jours · 10h00 – 23h30</li>
          </ul>
        </div>

        <div>
          <h3 class="font-display text-lg tracking-wider text-gold-text">Navigation</h3>
          <ul class="mt-3 space-y-2 text-sm">
            <li>
              <RouterLink to="/" class="text-ink-muted/80 transition hover:text-gold-text">
                Accueil
              </RouterLink>
            </li>
            <li>
              <button
                type="button"
                class="text-ink-muted/80 transition hover:text-gold-text"
                @click="ui.openTableModal()"
              >
                Sélectionner une table
              </button>
            </li>
            <li v-if="auth.isClient">
              <RouterLink to="/menu" class="text-ink-muted/80 transition hover:text-gold-text">
                Consulter la carte
              </RouterLink>
            </li>
            <li>
              <RouterLink
                :to="auth.isStaff ? '/admin/dashboard' : '/login'"
                class="text-ink-muted/80 transition hover:text-gold-text"
              >
                {{ auth.isStaff ? 'Espace administration' : 'Accès équipe & cuisine' }}
              </RouterLink>
            </li>
          </ul>
        </div>
      </div>

      <div
        class="mt-10 flex flex-col items-center justify-between gap-3 border-t border-line-subtle pt-6 text-xs text-ink-muted/65 sm:flex-row"
      >
        <p>© {{ currentYear }} {{ GOLDEN_RESTAURANT.legalName }}. Tous droits réservés.</p>
        <p>TVA 20 % incluse sur l’ensemble des tarifs affichés en Ariary (Ar).</p>
      </div>
    </div>
  </footer>
</template>
