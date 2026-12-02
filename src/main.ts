import '@fontsource/bebas-neue/400.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/700.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/cormorant-garamond/600-italic.css';

import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './App.vue';
import { vReveal } from './directives/reveal';
import router from './router';
import { registerApiHooks } from './services/api';
import { useAuthStore } from './stores/auth.store';
import { useBrandingStore } from './stores/branding.store';
import { useUiStore } from './stores/ui.store';
import './style.css';

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);
app.use(router);
app.directive('reveal', vReveal);

const uiStore = useUiStore(pinia);
const authStore = useAuthStore(pinia);
const brandingStore = useBrandingStore(pinia);

uiStore.applyTheme(uiStore.theme);
brandingStore.applyCurrentBranding();
void brandingStore.load();

registerApiHooks({
  onLoadingChange: (delta) => {
    uiStore.trackRequest(delta);
  },
  onUnauthorized: () => {
    const wasStaff = authStore.isStaff;
    authStore.clearSession();
    uiStore.warning('Session expirée', 'Veuillez vous reconnecter.');
    void router.push(wasStaff ? '/login' : '/?selectTable=1');
  },
});

app.mount('#root');
