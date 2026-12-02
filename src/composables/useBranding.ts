import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useBrandingStore } from '@/stores/branding.store';

export function useBranding() {
  const store = useBrandingStore();
  const {
    branding,
    draft,
    activeConfig,
    loading,
    saving,
    dirty,
    persistedSource,
    previewActive,
    displayName,
    logoSrc,
    invoiceLogoSrc,
    currency,
    vatRate,
    cssVariables,
  } = storeToRefs(store);

  const hasCustomLogo = computed(() => Boolean(logoSrc.value));
  const fullHeroTitle = computed(() =>
    [activeConfig.value.heroTitleLine1, activeConfig.value.heroTitleLine2]
      .filter((part) => part && part.trim().length > 0)
      .join(' '),
  );

  return {
    store,
    branding,
    draft,
    activeConfig,
    loading,
    saving,
    dirty,
    persistedSource,
    previewActive,
    displayName,
    logoSrc,
    invoiceLogoSrc,
    currency,
    vatRate,
    cssVariables,
    hasCustomLogo,
    fullHeroTitle,
  };
}
