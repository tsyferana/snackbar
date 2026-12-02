<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { Lock, Mail } from 'lucide-vue-next';
import BrandLogo from '@/components/BrandLogo.vue';
import BaseInput from '@/components/ui/BaseInput.vue';
import { useBranding } from '@/composables/useBranding';
import { extractFrenchErrorMessage } from '@/services/api';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();
const { displayName, logoSrc } = useBranding();

const email = ref('');
const password = ref('');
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
    <div class="surface-floating w-full max-w-md rounded-2xl bg-surface-card p-7 sm:p-9">
      <div class="text-center">
        <BrandLogo :src="logoSrc" :alt="displayName" size="lg" class="mx-auto" />
        <h1 class="mt-4 font-display text-4xl tracking-wider text-ink-strong">
          ESPACE <span class="text-primary">ÉQUIPE</span>
        </h1>
        <p class="mt-1.5 text-sm text-ink-muted/75">
          {{ displayName }} · Connectez-vous pour accéder à la caisse, à la cuisine et à l’administration.
        </p>
      </div>

      <div
        v-if="formError"
        role="alert"
        class="surface-inset mt-6 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-200 light:bg-rose-50 light:text-rose-800 shadow-[var(--shadow-error)]"
      >
        {{ formError }}
      </div>

      <form class="mt-6 space-y-5" novalidate @submit.prevent="handleLogin">
        <BaseInput
          id="login-email"
          v-model="email"
          label="Adresse e-mail"
          type="email"
          autocomplete="email"
          required
          placeholder="agent@goldenfood.mg"
          :invalid="Boolean(formError)"
        >
          <template #prefix>
            <Mail class="field-icon h-4 w-4 shrink-0 text-primary/85 transition-colors" aria-hidden="true" />
          </template>
        </BaseInput>

        <BaseInput
          id="login-password"
          v-model="password"
          label="Mot de passe"
          type="password"
          autocomplete="current-password"
          required
          password-toggle
          placeholder="••••••••"
          :invalid="Boolean(formError)"
        >
          <template #prefix>
            <Lock class="field-icon h-4 w-4 shrink-0 text-primary/85 transition-colors" aria-hidden="true" />
          </template>
        </BaseInput>

        <button
          type="submit"
          :disabled="submitting"
          class="btn-3d flex min-h-[48px] w-full items-center justify-center rounded-xl px-5 py-3 text-sm font-bold disabled:opacity-50"
        >
          {{ submitting ? 'Connexion en cours...' : 'Se connecter' }}
        </button>
      </form>

      <div class="mt-6 pt-5 shadow-[inset_0_1px_0_rgb(var(--shadow-light)/0.06)]">
        <p class="text-center text-xs font-medium text-ink-muted/70">
          Accès rapides de démonstration
        </p>
        <div class="mt-3 grid grid-cols-2 gap-3">
          <button
            type="button"
            class="btn-3d-secondary min-h-[40px] rounded-xl px-3 text-xs font-semibold text-gold-text"
            @click="email = 'admin@goldenfood.mg'; password = 'admin123'"
          >
            Remplir Admin
          </button>
          <button
            type="button"
            class="btn-3d-secondary min-h-[40px] rounded-xl px-3 text-xs font-semibold text-ink-main"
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
