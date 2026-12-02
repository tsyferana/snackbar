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
  <footer class="border-t border-[#C9A227]/15 bg-[#0D0D0D] text-[#E8E6E4]">
    <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div class="grid grid-cols-1 gap-10 md:grid-cols-3">
        <div>
          <div class="flex items-center gap-3">
            <span
              class="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#E8C04A] to-[#C9A227] text-[#0A0A0A]"
            >
              <UtensilsCrossed class="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p class="font-display text-2xl tracking-[0.08em]">
                <span class="text-white">{{ GOLDEN_RESTAURANT.brandFirst }}</span>
                <span class="ml-1.5 text-[#C9A227]">{{ GOLDEN_RESTAURANT.brandSecond }}</span>
              </p>
              <p class="text-xs tracking-widest text-[#E8C04A]/80 uppercase">
                {{ GOLDEN_RESTAURANT.legalName }}
              </p>
            </div>
          </div>
          <p class="mt-4 max-w-sm text-sm leading-relaxed text-[#E8E6E4]/70">
            Une cuisine snack-bar gastronomique servie à votre table, alliant produits frais, cuisson
            minute et facturation numérique instantanée.
          </p>
        </div>

        <div>
          <h3 class="font-display text-lg tracking-wider text-[#E8C04A]">Coordonnées</h3>
          <ul class="mt-3 space-y-2 text-sm text-[#E8E6E4]/75">
            <li>{{ GOLDEN_RESTAURANT.address }}</li>
            <li>Tél : {{ GOLDEN_RESTAURANT.phone }}</li>
            <li>E-mail : {{ GOLDEN_RESTAURANT.email }}</li>
            <li>Ouvert tous les jours · 10h00 – 23h30</li>
          </ul>
        </div>

        <div>
          <h3 class="font-display text-lg tracking-wider text-[#E8C04A]">Navigation</h3>
          <ul class="mt-3 space-y-2 text-sm">
            <li>
              <RouterLink to="/" class="text-[#E8E6E4]/75 transition hover:text-[#E8C04A]">
                Accueil
              </RouterLink>
            </li>
            <li>
              <button
                type="button"
                class="text-[#E8E6E4]/75 transition hover:text-[#E8C04A]"
                @click="ui.openTableModal()"
              >
                Sélectionner une table
              </button>
            </li>
            <li v-if="auth.isClient">
              <RouterLink to="/menu" class="text-[#E8E6E4]/75 transition hover:text-[#E8C04A]">
                Consulter la carte
              </RouterLink>
            </li>
            <li>
              <RouterLink
                :to="auth.isStaff ? '/admin/dashboard' : '/login'"
                class="text-[#E8E6E4]/75 transition hover:text-[#E8C04A]"
              >
                {{ auth.isStaff ? 'Espace administration' : 'Accès équipe & cuisine' }}
              </RouterLink>
            </li>
          </ul>
        </div>
      </div>

      <div
        class="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#E8E6E4]/55 sm:flex-row"
      >
        <p>© {{ currentYear }} {{ GOLDEN_RESTAURANT.legalName }}. Tous droits réservés.</p>
        <p>TVA 20 % incluse sur l’ensemble des tarifs affichés en Ariary (Ar).</p>
      </div>
    </div>
  </footer>
</template>
