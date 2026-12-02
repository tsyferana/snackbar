<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import {
  LogOut,
  Menu,
  Moon,
  ShoppingBag,
  Sun,
  X,
} from 'lucide-vue-next';
import BrandLogo from '@/components/BrandLogo.vue';
import { useBranding } from '@/composables/useBranding';
import { useScrollPosition } from '@/composables/useScrollPosition';
import { useAuthStore } from '@/stores/auth.store';
import { useCartStore } from '@/stores/cart.store';
import { useUiStore } from '@/stores/ui.store';
import { DEFAULT_BRANDING } from '@/utils/themePresets';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const cart = useCartStore();
const ui = useUiStore();
const { activeConfig, logoSrc } = useBranding();
const { isScrolled } = useScrollPosition(40);

const mobileMenuOpen = ref(false);

const isOverDarkHero = computed(() => route.name === 'home' && !isScrolled.value);

const brandDisplay = computed(() => {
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

const activeTableLabel = computed(() => {
  if (auth.isClient && auth.tableId) {
    return `Table ${auth.tableId}`;
  }
  return 'Choisir une table';
});

function handleTableAction(): void {
  mobileMenuOpen.value = false;
  ui.openTableModal();
}

function handleCartAction(): void {
  mobileMenuOpen.value = false;
  if (auth.isClient) {
    ui.openCartDrawer();
  } else {
    ui.openTableModal();
  }
}

function handleLogout(): void {
  mobileMenuOpen.value = false;
  auth.logout();
  ui.info('Session terminée', 'Vous avez quitté la session de table.');
  void router.push('/');
}
</script>

<template>
  <header
    class="fixed inset-x-0 top-0 z-50 transition-all duration-300"
    :class="
      isOverDarkHero
        ? 'bg-gradient-to-b from-black/80 via-black/45 to-transparent py-4'
        : 'border-b border-primary/20 bg-surface-card/92 py-2.5 shadow-[0_8px_32px_rgba(0,0,0,0.45)] light:shadow-[0_8px_28px_rgba(28,23,18,0.08)] backdrop-blur-xl'
    "
  >
    <div class="flex w-full items-center justify-between gap-6 px-4 sm:px-8 lg:px-12">
      <!-- Brand Zone -->
      <RouterLink
        to="/"
        class="group flex shrink-0 items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-vivid"
      >
        <BrandLogo
          :src="logoSrc"
          :alt="activeConfig.name"
          :size="isScrolled ? 'sm' : 'md'"
          class="group-hover:scale-105"
        />
        <span class="font-display text-2xl tracking-[0.08em] whitespace-nowrap">
          <span :class="isOverDarkHero ? 'text-white' : 'text-ink-strong'">
            {{ brandDisplay.first }}
          </span>
          <span v-if="brandDisplay.second" class="ml-1.5 text-primary">{{ brandDisplay.second }}</span>
        </span>
      </RouterLink>

      <!-- Desktop Navigation Links -->
      <nav
        class="hidden items-center justify-center gap-8 text-sm font-medium md:flex md:flex-1"
        aria-label="Navigation principale"
      >
        <RouterLink
          to="/"
          class="relative shrink-0 py-1 whitespace-nowrap transition-colors"
          :class="
            route.name === 'home'
              ? isOverDarkHero
                ? 'text-primary-light'
                : 'text-gold-text'
              : isOverDarkHero
                ? 'text-white/85 hover:text-primary-light'
                : 'text-ink-muted/85 hover:text-gold-text'
          "
        >
          Accueil
        </RouterLink>
        <RouterLink
          v-if="auth.isClient"
          to="/menu"
          class="relative shrink-0 py-1 whitespace-nowrap transition-colors"
          :class="
            route.name === 'menu'
              ? isOverDarkHero
                ? 'text-primary-light'
                : 'text-gold-text'
              : isOverDarkHero
                ? 'text-white/85 hover:text-primary-light'
                : 'text-ink-muted/85 hover:text-gold-text'
          "
        >
          La Carte
        </RouterLink>
        <RouterLink
          v-if="auth.isClient"
          to="/cart"
          class="relative shrink-0 py-1 whitespace-nowrap transition-colors"
          :class="
            route.name === 'cart'
              ? isOverDarkHero
                ? 'text-primary-light'
                : 'text-gold-text'
              : isOverDarkHero
                ? 'text-white/85 hover:text-primary-light'
                : 'text-ink-muted/85 hover:text-gold-text'
          "
        >
          Panier
        </RouterLink>
        <RouterLink
          v-if="auth.isClient"
          to="/order-status"
          class="relative shrink-0 py-1 whitespace-nowrap transition-colors"
          :class="
            route.name === 'order-status'
              ? isOverDarkHero
                ? 'text-primary-light'
                : 'text-gold-text'
              : isOverDarkHero
                ? 'text-white/85 hover:text-primary-light'
                : 'text-ink-muted/85 hover:text-gold-text'
          "
        >
          Suivi
        </RouterLink>
        <RouterLink
          :to="auth.isStaff ? '/admin/dashboard' : '/login'"
          class="relative shrink-0 py-1 whitespace-nowrap transition-colors"
          :class="
            route.name === 'login'
              ? isOverDarkHero
                ? 'text-primary-light'
                : 'text-gold-text'
              : isOverDarkHero
                ? 'text-white/85 hover:text-primary-light'
                : 'text-ink-muted/85 hover:text-gold-text'
          "
        >
          {{ auth.isStaff ? 'Administration' : 'Espace Équipe' }}
        </RouterLink>
      </nav>

      <!-- Right Actions -->
      <div class="flex shrink-0 items-center gap-2.5">
        <button
          type="button"
          :aria-label="ui.theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'"
          :title="ui.theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'"
          class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition focus-visible:outline-2 focus-visible:outline-primary-vivid"
          :class="
            isOverDarkHero
              ? 'border-primary/35 bg-black/50 text-primary-light hover:border-primary-light'
              : 'border-primary/35 bg-surface-elevated text-gold-text hover:border-primary-vivid'
          "
          @click="ui.toggleTheme()"
        >
          <Sun v-if="ui.theme === 'dark'" class="h-4.5 w-4.5" aria-hidden="true" />
          <Moon v-else class="h-4.5 w-4.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          class="hidden min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold tracking-wide whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-primary-vivid sm:inline-flex"
          :class="
            isOverDarkHero
              ? 'border-primary/35 bg-black/50 text-white hover:border-primary-light hover:text-primary-light'
              : 'border-primary/35 bg-surface-elevated text-ink-main hover:border-primary-vivid hover:text-gold-text'
          "
          @click="handleTableAction"
        >
          <span>{{ activeTableLabel }}</span>
        </button>

        <button
          v-if="auth.isClient"
          type="button"
          aria-label="Ouvrir le panier"
          class="relative flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl bg-primary-vivid px-3.5 py-2 text-xs font-bold whitespace-nowrap text-on-primary shadow-[0_4px_18px_rgb(var(--color-primary-vivid)/0.3)] transition hover:bg-primary-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-vivid"
          @click="handleCartAction"
        >
          <ShoppingBag class="h-4 w-4 shrink-0" aria-hidden="true" />
          <span class="hidden sm:inline">Panier</span>
          <span
            v-if="cart.totalItems > 0"
            class="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-bg-deep px-1.5 text-[11px] font-bold text-primary-light tabular-nums"
          >
            {{ cart.totalItems }}
          </span>
        </button>

        <button
          v-if="auth.isClient"
          type="button"
          aria-label="Changer ou quitter la table"
          title="Quitter la session table"
          class="hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition hover:border-rose-400/40 hover:text-rose-400 md:inline-flex"
          :class="
            isOverDarkHero
              ? 'border-white/15 bg-black/45 text-white/80'
              : 'border-line-subtle bg-surface-elevated text-ink-muted/75'
          "
          @click="handleLogout"
        >
          <LogOut class="h-4 w-4" aria-hidden="true" />
        </button>

        <!-- Mobile hamburger -->
        <button
          type="button"
          class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition hover:border-primary-vivid md:hidden"
          :class="
            isOverDarkHero
              ? 'border-primary/35 bg-black/55 text-white'
              : 'border-primary/30 bg-surface-elevated text-ink-main'
          "
          :aria-expanded="mobileMenuOpen"
          aria-label="Ouvrir le menu de navigation"
          @click="mobileMenuOpen = !mobileMenuOpen"
        >
          <X v-if="mobileMenuOpen" class="h-5 w-5" />
          <Menu v-else class="h-5 w-5" />
        </button>
      </div>
    </div>

    <!-- Mobile Navigation Drawer -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 -translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <div
        v-if="mobileMenuOpen"
        class="border-t border-primary/20 bg-surface-card/95 px-4 py-4 backdrop-blur-xl md:hidden"
      >
        <nav class="flex flex-col gap-2" aria-label="Navigation mobile">
          <RouterLink
            to="/"
            class="flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-medium text-ink-main hover:bg-surface-elevated"
            @click="mobileMenuOpen = false"
          >
            Accueil
          </RouterLink>
          <RouterLink
            v-if="auth.isClient"
            to="/menu"
            class="flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-medium text-ink-main hover:bg-surface-elevated"
            @click="mobileMenuOpen = false"
          >
            La Carte
          </RouterLink>
          <RouterLink
            v-if="auth.isClient"
            to="/cart"
            class="flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-sm font-medium text-ink-main hover:bg-surface-elevated"
            @click="mobileMenuOpen = false"
          >
            <span>Panier</span>
            <span v-if="cart.totalItems > 0" class="text-xs font-bold text-gold-text tabular-nums">
              {{ cart.totalItems }} article{{ cart.totalItems > 1 ? 's' : '' }}
            </span>
          </RouterLink>
          <RouterLink
            v-if="auth.isClient"
            to="/order-status"
            class="flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-medium text-ink-main hover:bg-surface-elevated"
            @click="mobileMenuOpen = false"
          >
            Suivi de commande
          </RouterLink>
          <button
            type="button"
            class="flex min-h-[44px] items-center rounded-xl border border-primary/30 bg-surface-elevated px-3.5 text-left text-sm font-semibold text-gold-text"
            @click="handleTableAction"
          >
            {{ activeTableLabel }}
          </button>
          <RouterLink
            :to="auth.isStaff ? '/admin/dashboard' : '/login'"
            class="flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-medium text-ink-muted/85 hover:bg-surface-elevated"
            @click="mobileMenuOpen = false"
          >
            {{ auth.isStaff ? 'Tableau de bord Admin' : 'Connexion Équipe' }}
          </RouterLink>
          <button
            v-if="auth.isClient"
            type="button"
            class="flex min-h-[44px] items-center rounded-xl px-3.5 text-left text-sm font-medium text-rose-400 hover:bg-rose-500/10 light:text-rose-700"
            @click="handleLogout"
          >
            Quitter la table
          </button>
        </nav>
      </div>
    </Transition>
  </header>
</template>
