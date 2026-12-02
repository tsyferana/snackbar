<script setup lang="ts">
import AppFooter from '@/components/AppFooter.vue';
import AppNavbar from '@/components/AppNavbar.vue';
import BackToTop from '@/components/BackToTop.vue';
import ScrollProgressBar from '@/components/ScrollProgressBar.vue';
</script>

<template>
  <div class="flex min-h-screen flex-col bg-surface-page text-ink-main transition-colors duration-200">
    <ScrollProgressBar />
    <AppNavbar />
    <main class="flex-1">
      <slot />
    </main>
    <AppFooter />
    <BackToTop />
  </div>
</template>
