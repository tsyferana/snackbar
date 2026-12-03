<script setup lang="ts">
import { computed } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import CartDrawer from '@/components/CartDrawer.vue';
import TableSelector from '@/components/TableSelector.vue';
import ToastContainer from '@/components/ToastContainer.vue';
import AdminLayout from '@/layouts/AdminLayout.vue';
import PublicLayout from '@/layouts/PublicLayout.vue';
import { useOrdersSync } from '@/composables/useOrdersSync';
import { useStatusNotifications } from '@/composables/useStatusNotifications';
import { useUiStore } from '@/stores/ui.store';

const route = useRoute();
const ui = useUiStore();
useOrdersSync();
const { liveAnnouncement } = useStatusNotifications();

const currentLayout = computed(() =>
  route.meta.layout === 'admin' ? AdminLayout : PublicLayout,
);
</script>

<template>
  <!-- Global non-intrusive loading progress line -->
  <div
    v-if="ui.isGlobalLoading"
    class="pointer-events-none fixed inset-x-0 top-0 z-[90] h-[2px] animate-pulse bg-primary-light"
    aria-hidden="true"
  />

  <component :is="currentLayout">
    <RouterView v-slot="{ Component }">
      <Transition
        mode="out-in"
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <component :is="Component" />
      </Transition>
    </RouterView>
  </component>

  <TableSelector />
  <CartDrawer />
  <ToastContainer />
  <div class="sr-only" aria-live="polite" aria-atomic="true">
    {{ liveAnnouncement }}
  </div>
</template>
