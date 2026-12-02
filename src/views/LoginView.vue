<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { Eye, EyeOff, Lock, Mail, UtensilsCrossed } from 'lucide-vue-next';
import { extractFrenchErrorMessage } from '@/services/api';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const email = ref('');
const password = ref('');
const showPassword = ref(false);
const submitting = ref(false);
const formError = ref<string | null>(null);

async function handleLogin(): Promise<void> {
  formError.value = null;
  const cleanEmail = email.value.trim();

  if (!cleanEmail || !cleanEmail.includes('@')) {
    formError.value = 'Veuillez saisir une adresse e-mail valide.';
    return;
  }
  if (password.value.length < 4) {
    formError.value = 'Veuillez saisir votre mot de passe (4 caractères minimum).';
    return;
  }

  submitting.value = true;
  try {
    const user = await auth.login({ email: cleanEmail, password: password.value });
    ui.success(`Bienvenue ${user.name}`, 'Connexion à l’espace de gestion réussie.');
    if (user.role === 'CLIENT') {
      await router.push('/menu');
    } else {
      await router.push('/admin/dashboard');
    }
  } catch (err) {
    formError.value = extractFrenchErrorMessage(err);
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <section class="flex min-h-screen items-center justify-center bg-surface-page px-4 pt-24 pb-16 transition-colors duration-200">
    <div
      class="w-full max-w-md rounded-2xl border border-[#C9A227]/30 bg-surface-card p-7 shadow-[0_24px_60px_rgba(0,0,0,0.65)] light:shadow-[0_18px_48px_rgba(28,23,18,0.1)] sm:p-9"
    >
      <div class="text-center">
        <div
          class="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#E8C04A] to-[#C9A227] text-[#0A0A0A] shadow-[0_6px_20px_rgba(212,175,55,0.35)]"
        >
          <UtensilsCrossed class="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 class="mt-4 font-display text-4xl tracking-wider text-ink-strong">
          ESPACE <span class="text-[#C9A227]">ÉQUIPE</span>
        </h1>
        <p class="mt-1.5 text-sm text-ink-muted/75">
          Connectez-vous pour accéder à la caisse, à la cuisine et à l’administration.
        </p>
      </div>

      <div
        v-if="formError"
        role="alert"
        class="mt-6 rounded-xl border border-rose-500/45 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 light:bg-rose-50 light:text-rose-800"
      >
        {{ formError }}
      </div>

      <form class="mt-6 space-y-5" novalidate @submit.prevent="handleLogin">
        <div>
          <label for="login-email" class="block text-xs font-semibold tracking-wide text-ink-main">
            Adresse e-mail
          </label>
          <div class="relative mt-2">
            <Mail
              class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C9A227]/85"
              aria-hidden="true"
            />
            <input
              id="login-email"
              v-model="email"
              type="email"
              autocomplete="email"
              required
              placeholder="agent@goldenfood.mg"
              class="min-h-[46px] w-full rounded-xl border border-line-strong bg-surface-elevated pr-4 pl-10 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            for="login-password"
            class="block text-xs font-semibold tracking-wide text-ink-main"
          >
            Mot de passe
          </label>
          <div class="relative mt-2">
            <Lock
              class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C9A227]/85"
              aria-hidden="true"
            />
            <input
              id="login-password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              required
              placeholder="••••••••"
              class="min-h-[46px] w-full rounded-xl border border-line-strong bg-surface-elevated pr-11 pl-10 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:border-[#D4AF37] focus:outline-none"
            />
            <button
              type="button"
              :aria-label="showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
              class="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted/70 hover:text-gold-text"
              @click="showPassword = !showPassword"
            >
              <EyeOff v-if="showPassword" class="h-4 w-4" aria-hidden="true" />
              <Eye v-else class="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <button
          type="submit"
          :disabled="submitting"
          class="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-bold text-[#0A0A0A] shadow-[0_8px_24px_rgba(212,175,55,0.28)] transition hover:bg-[#E8C04A] disabled:opacity-50"
        >
          {{ submitting ? 'Connexion en cours...' : 'Se connecter' }}
        </button>
      </form>

      <div class="mt-6 border-t border-line-subtle pt-5">
        <p class="text-center text-xs font-medium text-ink-muted/70">
          Accès rapides de démonstration
        </p>
        <div class="mt-3 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            class="min-h-[40px] rounded-xl border border-[#C9A227]/35 bg-surface-elevated px-3 text-xs font-semibold text-gold-text transition hover:border-[#D4AF37]"
            @click="email = 'admin@goldenfood.mg'; password = 'admin123'"
          >
            Remplir Admin
          </button>
          <button
            type="button"
            class="min-h-[40px] rounded-xl border border-line-strong bg-surface-elevated px-3 text-xs font-semibold text-ink-main transition hover:border-[#C9A227]/45"
            @click="email = 'agent@goldenfood.mg'; password = 'agent123'"
          >
            Remplir Agent
          </button>
        </div>

        <div class="mt-4 text-center">
          <button
            type="button"
            class="text-xs font-medium text-gold-text transition hover:underline"
            @click="ui.openTableModal()"
          >
            Vous êtes client ? Choisir une table pour commander
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
