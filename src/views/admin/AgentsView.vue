<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { Edit3, Plus, RefreshCw, Search, Trash2, Users, X } from 'lucide-vue-next';
import ConfirmDialog from '@/components/ConfirmDialog.vue';
import SkeletonTable from '@/components/SkeletonTable.vue';
import { extractFrenchErrorMessage } from '@/services/api';
import { userService } from '@/services/user.service';
import { useUiStore } from '@/stores/ui.store';
import type { AgentPayload, User } from '@/types';

const ui = useUiStore();

const agents = ref<User[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);
const searchQuery = ref('');

const modalOpen = ref(false);
const editingAgent = ref<User | null>(null);
const saving = ref(false);
const formError = ref<string | null>(null);

const deleteTarget = ref<User | null>(null);
const deleting = ref(false);

const form = reactive<AgentPayload>({
  name: '',
  email: '',
  password: '',
  role: 'AGENT',
});

const filteredAgents = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return agents.value;
  return agents.value.filter(
    (a) =>
      a.name.toLowerCase().includes(q) ||
      a.email.toLowerCase().includes(q) ||
      a.role.toLowerCase().includes(q),
  );
});

async function loadAgents(): Promise<void> {
  loading.value = true;
  error.value = null;
  try {
    agents.value = await userService.getAgents();
  } catch (err) {
    error.value = extractFrenchErrorMessage(err);
  } finally {
    loading.value = false;
  }
}

function openCreate(): void {
  editingAgent.value = null;
  form.name = '';
  form.email = '';
  form.password = '';
  form.role = 'AGENT';
  formError.value = null;
  modalOpen.value = true;
}

function openEdit(agent: User): void {
  editingAgent.value = agent;
  form.name = agent.name;
  form.email = agent.email;
  form.password = '';
  form.role = agent.role === 'ADMIN' ? 'ADMIN' : 'AGENT';
  formError.value = null;
  modalOpen.value = true;
}

async function saveAgent(): Promise<void> {
  formError.value = null;
  if (!form.name.trim()) {
    formError.value = 'Le nom est obligatoire.';
    return;
  }
  if (!form.email.trim() || !form.email.includes('@')) {
    formError.value = 'Une adresse e-mail valide est requise.';
    return;
  }
  if (!editingAgent.value && (!form.password || form.password.length < 6)) {
    formError.value = 'Le mot de passe doit contenir au moins 6 caractères.';
    return;
  }

  saving.value = true;
  try {
    if (editingAgent.value) {
      const updated = await userService.updateAgent(editingAgent.value.id, {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password?.trim() || undefined,
        role: form.role,
      });
      const idx = agents.value.findIndex((a) => a.id === updated.id);
      if (idx !== -1) agents.value[idx] = updated;
      ui.success('Compte mis à jour', updated.name);
    } else {
      const created = await userService.createAgent({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password?.trim(),
        role: form.role,
      });
      agents.value.unshift(created);
      ui.success('Agent créé', created.name);
    }
    modalOpen.value = false;
  } catch (err) {
    formError.value = extractFrenchErrorMessage(err);
  } finally {
    saving.value = false;
  }
}

async function confirmDelete(): Promise<void> {
  if (!deleteTarget.value) return;
  deleting.value = true;
  try {
    await userService.deleteAgent(deleteTarget.value.id);
    agents.value = agents.value.filter((a) => a.id !== deleteTarget.value?.id);
    ui.success('Compte supprimé', deleteTarget.value.name);
    deleteTarget.value = null;
  } catch (err) {
    ui.error('Suppression impossible', extractFrenchErrorMessage(err));
  } finally {
    deleting.value = false;
  }
}

watch(
  () => ui.refreshTrigger,
  () => {
    void loadAgents();
  },
);

onMounted(() => {
  void loadAgents();
});
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-display text-4xl tracking-wider text-ink-strong sm:text-5xl">
          GESTION DES <span class="text-gold-text">AGENTS</span>
        </h1>
        <p class="mt-1 text-sm text-ink-muted/75">
          Administration des accès caissiers, cuisiniers et administrateurs.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-primary/35 bg-surface-card px-4 py-2 text-xs font-semibold text-ink-main hover:border-primary-light light:shadow-xs"
          @click="loadAgents"
        >
          <RefreshCw class="h-4 w-4" :class="{ 'animate-spin': loading }" aria-hidden="true" />
          <span>Actualiser</span>
        </button>

        <button
          type="button"
          class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-vivid px-4 py-2 text-xs font-bold text-on-primary hover:bg-primary-light"
          @click="openCreate"
        >
          <Plus class="h-4 w-4" aria-hidden="true" />
          <span>Nouvel agent</span>
        </button>
      </div>
    </div>

    <div class="rounded-2xl border border-primary/25 bg-surface-card p-4 light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]">
      <div class="relative w-full">
        <Search
          class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-primary/85"
          aria-hidden="true"
        />
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Rechercher par nom, e-mail ou rôle..."
          aria-label="Rechercher un agent"
          class="min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated pr-3 pl-10 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
        />
      </div>
    </div>

    <div
      v-if="error"
      role="alert"
      class="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-center text-sm text-rose-200 light:bg-rose-50 light:text-rose-800"
    >
      {{ error }}
    </div>

    <SkeletonTable v-else-if="loading && agents.length === 0" :rows="5" />

    <div
      v-else-if="filteredAgents.length === 0"
      class="rounded-2xl border border-primary/25 bg-surface-card py-16 text-center light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]"
    >
      <Users class="mx-auto h-10 w-10 text-primary/65" aria-hidden="true" />
      <p class="mt-3 text-base font-semibold text-ink-main">Aucun agent trouvé</p>
    </div>

    <div v-else class="overflow-hidden rounded-2xl border border-primary/25 bg-surface-card light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]">
      <table class="w-full text-left text-sm">
        <thead class="border-b border-line-subtle bg-surface-elevated text-xs text-gold-text uppercase">
          <tr>
            <th class="px-5 py-3.5">Nom</th>
            <th class="px-5 py-3.5">E-mail</th>
            <th class="px-5 py-3.5">Rôle</th>
            <th class="px-5 py-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line-subtle">
          <tr
            v-for="agent in filteredAgents"
            :key="agent.id"
            class="transition hover:bg-ink-muted/[0.04]"
          >
            <td class="px-5 py-4 font-semibold text-ink-main">{{ agent.name }}</td>
            <td class="px-5 py-4 text-xs text-ink-muted/75">{{ agent.email }}</td>
            <td class="px-5 py-4">
              <span
                class="inline-flex rounded-lg border px-2.5 py-0.5 text-xs font-semibold"
                :class="
                  agent.role === 'ADMIN'
                    ? 'border-primary/40 bg-primary/15 text-gold-text'
                    : 'border-sky-400/35 bg-sky-400/15 text-sky-200 light:border-sky-600/35 light:bg-sky-500/12 light:text-sky-800'
                "
              >
                {{ agent.role }}
              </span>
            </td>
            <td class="px-5 py-4">
              <div class="flex items-center justify-end gap-2">
                <button
                  type="button"
                  aria-label="Modifier l'agent"
                  class="flex h-9 w-9 items-center justify-center rounded-lg border border-line-strong bg-surface-elevated text-ink-muted hover:border-primary-vivid hover:text-gold-text"
                  @click="openEdit(agent)"
                >
                  <Edit3 class="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Supprimer l'agent"
                  class="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/25 light:bg-rose-50 light:text-rose-700 light:hover:bg-rose-100"
                  @click="deleteTarget = agent"
                >
                  <Trash2 class="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Create / Edit Modal -->
    <Teleport to="body">
      <div
        v-if="modalOpen"
        class="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm light:bg-[#1C1712]/45"
        role="dialog"
        aria-modal="true"
        @click.self="!saving && (modalOpen = false)"
      >
        <div
          class="w-full max-w-md rounded-2xl border border-primary/35 bg-surface-card p-6 text-ink-main shadow-2xl"
        >
          <div class="flex items-center justify-between border-b border-line-subtle pb-3">
            <h2 class="font-display text-2xl text-ink-strong">
              {{ editingAgent ? 'MODIFIER LE COMPTE' : 'NOUVEL AGENT' }}
            </h2>
            <button
              type="button"
              aria-label="Fermer"
              class="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted/75 hover:bg-ink-muted/10"
              @click="modalOpen = false"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <div
            v-if="formError"
            role="alert"
            class="mt-4 rounded-xl border border-rose-500/45 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200 light:bg-rose-50 light:text-rose-800"
          >
            {{ formError }}
          </div>

          <form class="mt-4 space-y-4" @submit.prevent="saveAgent">
            <div>
              <label for="agent-name" class="block text-xs font-semibold text-ink-main">
                Nom complet
              </label>
              <input
                id="agent-name"
                v-model="form.name"
                type="text"
                required
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong focus:border-primary-vivid focus:outline-none"
              />
            </div>

            <div>
              <label for="agent-email" class="block text-xs font-semibold text-ink-main">
                Adresse e-mail
              </label>
              <input
                id="agent-email"
                v-model="form.email"
                type="email"
                required
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong focus:border-primary-vivid focus:outline-none"
              />
            </div>

            <div>
              <label for="agent-password" class="block text-xs font-semibold text-ink-main">
                {{
                  editingAgent
                    ? 'Nouveau mot de passe (optionnel)'
                    : 'Mot de passe (min. 6 caractères)'
                }}
              </label>
              <input
                id="agent-password"
                v-model="form.password"
                type="password"
                :required="!editingAgent"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong focus:border-primary-vivid focus:outline-none"
              />
            </div>

            <div>
              <label for="agent-role" class="block text-xs font-semibold text-ink-main">
                Rôle
              </label>
              <select
                id="agent-role"
                v-model="form.role"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong focus:border-primary-vivid focus:outline-none"
              >
                <option value="AGENT">AGENT</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>

            <div class="flex justify-end gap-3 pt-2">
              <button
                type="button"
                :disabled="saving"
                class="min-h-[44px] rounded-xl border border-line-strong bg-surface-elevated px-4 text-xs font-medium text-ink-muted"
                @click="modalOpen = false"
              >
                Annuler
              </button>
              <button
                type="submit"
                :disabled="saving"
                class="min-h-[44px] rounded-xl bg-primary-vivid px-5 text-xs font-bold text-on-primary hover:bg-primary-light disabled:opacity-50"
              >
                {{ saving ? 'Enregistrement...' : editingAgent ? 'Mettre à jour' : 'Créer' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <ConfirmDialog
      :open="Boolean(deleteTarget)"
      title="Supprimer cet agent ?"
      :message="`Confirmez-vous la suppression du compte de « ${deleteTarget?.name ?? ''} » ?`"
      confirm-label="Supprimer"
      destructive
      :loading="deleting"
      @cancel="deleteTarget = null"
      @confirm="confirmDelete"
    />
  </div>
</template>
