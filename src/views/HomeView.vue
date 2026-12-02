<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  ArrowRight,
  Award,
  ChevronLeft,
  ChevronRight,
  Clock,
  QrCode,
  UtensilsCrossed,
} from 'lucide-vue-next';
import AnimatedCounter from '@/components/AnimatedCounter.vue';
import { useBranding } from '@/composables/useBranding';
import { useReducedMotion } from '@/composables/useReducedMotion';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { HERO_SLIDES, SIGNATURE_SHOWCASE_IMAGES } from '@/utils/constants';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();
const { activeConfig, displayName } = useBranding();
const { reducedMotion } = useReducedMotion();

const currentSlideIndex = ref(0);
const parallaxOffset = ref(0);
const heroSectionRef = ref<HTMLElement | null>(null);
let carouselTimer: ReturnType<typeof setInterval> | null = null;
let rafId: number | null = null;

const activeSlide = computed(() => {
  const base = HERO_SLIDES[currentSlideIndex.value] ?? HERO_SLIDES[0];
  if (currentSlideIndex.value === 0) {
    return {
      ...base,
      kicker: activeConfig.value.badgeText || base.kicker,
      subtitle: activeConfig.value.heroSubtitle || base.subtitle,
    };
  }
  return base;
});

function nextSlide(): void {
  currentSlideIndex.value = (currentSlideIndex.value + 1) % HERO_SLIDES.length;
}

function prevSlide(): void {
  currentSlideIndex.value =
    (currentSlideIndex.value - 1 + HERO_SLIDES.length) % HERO_SLIDES.length;
}

function goToSlide(index: number): void {
  currentSlideIndex.value = index;
  restartAutoplay();
}

function restartAutoplay(): void {
  if (carouselTimer !== null) {
    clearInterval(carouselTimer);
    carouselTimer = null;
  }
  if (!reducedMotion.value) {
    carouselTimer = setInterval(nextSlide, 6500);
  }
}

function handleHeroKeydown(event: KeyboardEvent): void {
  if (event.key === 'ArrowLeft') {
    prevSlide();
    restartAutoplay();
  } else if (event.key === 'ArrowRight') {
    nextSlide();
    restartAutoplay();
  }
}

function updateParallax(): void {
  rafId = null;
  if (reducedMotion.value || !heroSectionRef.value) {
    parallaxOffset.value = 0;
    return;
  }
  const rect = heroSectionRef.value.getBoundingClientRect();
  const maxOffset = rect.height * 0.14;
  const scrollRatio = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
  parallaxOffset.value = Math.round(scrollRatio * maxOffset);
}

function onScrollParallax(): void {
  if (rafId !== null) return;
  rafId = window.requestAnimationFrame(updateParallax);
}

function handlePrimaryCta(): void {
  if (auth.isClient && auth.tableId) {
    void router.push('/menu');
  } else {
    ui.openTableModal();
  }
}

const advantages = [
  {
    icon: Clock,
    title: 'Service express à table',
    description:
      'Commandez directement depuis votre mobile sans attente. La cuisine reçoit votre ticket instantanément.',
  },
  {
    icon: Award,
    title: 'Qualité gastronomique',
    description:
      'Viandes sélectionnées, pains briochés dorés au four et sauces maison préparées chaque matin.',
  },
  {
    icon: QrCode,
    title: 'Facture & paiement QR',
    description:
      'Suivez la préparation en direct, téléchargez votre facture PDF et réglez rapidement par QR code.',
  },
];

const signatures = [
  {
    image: SIGNATURE_SHOWCASE_IMAGES[0],
    category: 'Burgers Signatures',
    title: 'Le Truffe & Cheddar Affiné',
    caption: 'Bœuf smashé minute, éclats de truffe noire, brioche dorée et frites maison.',
  },
  {
    image: SIGNATURE_SHOWCASE_IMAGES[1],
    category: 'Snacks Croustillants',
    title: 'Tenders Dorés au Miel Épicé',
    caption: 'Filets marinés 24h, panure dorée croustillante et sauce moutarde au miel.',
  },
  {
    image: SIGNATURE_SHOWCASE_IMAGES[2],
    category: 'Boissons Artisanales',
    title: 'Élixir Ambré Agrumes & Romarin',
    caption: 'Infusion pétillante d’agrumes pressés, sirop doré maison et brin de romarin frais.',
  },
];

const stats = [
  { label: 'Plats préparés chaque semaine', value: 1450, suffix: '+' },
  { label: 'Temps moyen en cuisine (min)', value: 12, suffix: ' min' },
  { label: 'Satisfaction de nos convives', value: 98, suffix: '%' },
  { label: 'Recettes artisanales à la carte', value: 36, suffix: '' },
];

onMounted(() => {
  restartAutoplay();
  window.addEventListener('scroll', onScrollParallax, { passive: true });
  if (route.query.selectTable === '1' && !auth.isClient) {
    ui.openTableModal();
  }
});

onUnmounted(() => {
  if (carouselTimer !== null) {
    clearInterval(carouselTimer);
  }
  window.removeEventListener('scroll', onScrollParallax);
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
  }
});
</script>

<template>
  <div>
    <!-- Fullscreen Hero Carousel -->
    <section
      ref="heroSectionRef"
      tabindex="0"
      :aria-label="`Présentation ${displayName}`"
      class="relative flex min-h-screen items-center justify-center overflow-hidden bg-black pt-16 outline-none"
      @keydown="handleHeroKeydown"
    >
      <!-- Carousel Background Slides with Parallax & Ken Burns -->
      <div
        class="absolute inset-0 overflow-hidden"
        :style="{ transform: `translate3d(0, ${parallaxOffset}px, 0)` }"
      >
        <TransitionGroup
          enter-active-class="transition-opacity duration-700 ease-out"
          enter-from-class="opacity-0"
          enter-to-class="opacity-100"
          leave-active-class="transition-opacity duration-700 ease-in"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <img
            :key="activeSlide.id"
            :src="activeSlide.image"
            :alt="activeSlide.alt"
            referrerpolicy="no-referrer"
            class="absolute inset-0 h-[114%] w-full object-cover"
            :class="{ 'animate-ken-burns': !reducedMotion }"
          />
        </TransitionGroup>

        <!-- Dark luxury scrim & grain texture -->
        <div
          class="absolute inset-0 bg-gradient-to-b from-black/75 via-black/55 to-surface-page"
          aria-hidden="true"
        />
        <div
          class="hero-grain pointer-events-none absolute inset-0 opacity-45"
          aria-hidden="true"
        />
      </div>

      <!-- Hero Content -->
      <div class="relative z-10 mx-auto max-w-5xl px-6 text-center sm:px-12">
        <span
          class="inline-flex items-center gap-2 rounded-full border border-primary/45 bg-black/70 px-4 py-1.5 text-xs font-semibold tracking-[0.22em] text-primary-light uppercase backdrop-blur-md"
        >
          <UtensilsCrossed class="h-3.5 w-3.5" aria-hidden="true" />
          {{ activeSlide.kicker }}
        </span>

        <h1
          class="mt-6 font-display text-6xl tracking-[0.06em] text-balance drop-shadow-[0_10px_28px_rgba(0,0,0,0.85)] sm:text-8xl md:text-9xl"
        >
          <span class="text-white">{{ activeConfig.heroTitleLine1 }}</span>
          <span v-if="activeConfig.heroTitleLine2" class="ml-3 text-primary-light">
            {{ activeConfig.heroTitleLine2 }}
          </span>
        </h1>

        <p
          class="mx-auto mt-4 max-w-2xl font-serif text-xl italic leading-relaxed text-white/95 sm:text-2xl"
        >
          {{ activeSlide.subtitle }}
        </p>

        <div class="mt-9 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            class="inline-flex min-h-[50px] items-center gap-2.5 rounded-xl bg-primary-vivid px-7 py-3.5 text-sm font-bold tracking-wide text-on-primary shadow-[0_10px_30px_rgb(var(--color-primary-vivid)/0.35)] transition hover:-translate-y-0.5 hover:bg-primary-light focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-vivid"
            @click="handlePrimaryCta"
          >
            <span>
              {{
                auth.isClient && auth.tableId
                  ? `Accéder à la carte (Table ${auth.tableId})`
                  : 'Choisir ma table & commander'
              }}
            </span>
            <ArrowRight class="h-4 w-4" aria-hidden="true" />
          </button>

          <a
            href="#signatures"
            class="inline-flex min-h-[50px] items-center rounded-xl border border-primary/40 bg-black/65 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition hover:border-primary-light hover:text-primary-light"
          >
            Découvrir nos signatures
          </a>
        </div>
      </div>

      <!-- Circular Carousel Arrows -->
      <button
        type="button"
        aria-label="Diapositive précédente"
        class="absolute top-1/2 left-4 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-primary/35 bg-black/70 text-white backdrop-blur-md transition hover:border-primary-light hover:bg-primary-vivid hover:text-on-primary sm:left-8"
        @click="prevSlide(); restartAutoplay()"
      >
        <ChevronLeft class="h-5 w-5" aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-label="Diapositive suivante"
        class="absolute top-1/2 right-4 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-primary/35 bg-black/70 text-white backdrop-blur-md transition hover:border-primary-light hover:bg-primary-vivid hover:text-on-primary sm:right-8"
        @click="nextSlide(); restartAutoplay()"
      >
        <ChevronRight class="h-5 w-5" aria-hidden="true" />
      </button>

      <!-- Slide Indicators -->
      <div
        class="absolute bottom-8 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2.5"
        role="tablist"
        aria-label="Sélection de diapositive"
      >
        <button
          v-for="(slide, idx) in HERO_SLIDES"
          :key="slide.id"
          type="button"
          role="tab"
          :aria-selected="idx === currentSlideIndex"
          :aria-label="`Afficher ${slide.kicker}`"
          class="h-2.5 rounded-full transition-all duration-300"
          :class="
            idx === currentSlideIndex
              ? 'w-8 bg-primary-vivid'
              : 'w-2.5 bg-white/35 hover:bg-white/60'
          "
          @click="goToSlide(idx)"
        />
      </div>
    </section>

    <!-- Signatures Gastronomiques -->
    <section id="signatures" class="bg-surface-section py-20 transition-colors duration-200">
      <div class="w-full px-4 sm:px-8 lg:px-12">
        <div v-reveal="{ variant: 'fade-up' }" class="max-w-2xl">
          <p class="text-xs font-semibold tracking-[0.2em] text-gold-text uppercase">
            Savoir-faire {{ displayName }}
          </p>
          <h2 class="mt-2 font-display text-4xl tracking-wider text-ink-strong sm:text-5xl">
            NOS CRÉATIONS <span class="text-primary">SIGNATURES</span>
          </h2>
          <p class="mt-3 text-sm leading-relaxed text-ink-muted/80 sm:text-base">
            Chaque assiette est préparée à la commande dans notre cuisine ouverte avec des
            ingrédients frais et un souci du détail constant.
          </p>
        </div>

        <div class="mt-12 grid grid-cols-1 gap-7 md:grid-cols-3">
          <article
            v-for="(item, idx) in signatures"
            :key="item.title"
            v-reveal="{ variant: 'fade-up', delay: idx * 80 }"
            class="group overflow-hidden rounded-2xl border border-primary/25 bg-surface-card transition-all duration-200 hover:-translate-y-1 hover:border-primary-vivid/60 light:shadow-[0_8px_28px_rgba(28,23,18,0.06)]"
          >
            <div class="aspect-[4/3] overflow-hidden bg-surface-elevated">
              <img
                :src="item.image"
                :alt="item.title"
                referrerpolicy="no-referrer"
                loading="lazy"
                class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div class="p-6">
              <p class="text-xs font-medium tracking-wider text-gold-text uppercase">
                {{ item.category }}
              </p>
              <h3 class="mt-2 text-xl font-semibold text-ink-main">{{ item.title }}</h3>
              <p class="mt-2 text-sm leading-relaxed text-ink-muted/75">{{ item.caption }}</p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Advantages Section -->
    <section class="bg-surface-page py-20 transition-colors duration-200">
      <div class="w-full px-4 sm:px-8 lg:px-12">
        <div v-reveal="{ variant: 'fade-up' }" class="text-center">
          <p class="text-xs font-semibold tracking-[0.2em] text-gold-text uppercase">
            Expérience fluide
          </p>
          <h2 class="mt-2 font-display text-4xl tracking-wider text-ink-strong sm:text-5xl">
            POURQUOI CHOISIR <span class="text-primary">{{ displayName.toUpperCase() }}</span>
          </h2>
        </div>

        <div class="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div
            v-for="(adv, idx) in advantages"
            :key="adv.title"
            v-reveal="{ variant: 'fade-up', delay: idx * 80 }"
            class="rounded-2xl border border-primary/25 bg-surface-card p-7 transition hover:border-primary-vivid/50 light:shadow-[0_8px_28px_rgba(28,23,18,0.06)]"
          >
            <div
              class="flex h-12 w-12 items-center justify-center rounded-xl border border-primary/35 bg-primary/12 text-gold-text"
            >
              <component :is="adv.icon" class="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 class="mt-5 text-lg font-semibold text-ink-main">{{ adv.title }}</h3>
            <p class="mt-2 text-sm leading-relaxed text-ink-muted/75">{{ adv.description }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Restaurant Stats with Animated Counters -->
    <section class="border-t border-primary/20 bg-surface-section py-16 transition-colors duration-200">
      <div class="w-full px-4 sm:px-8 lg:px-12">
        <div class="grid grid-cols-2 gap-6 lg:grid-cols-4">
          <div
            v-for="(stat, idx) in stats"
            :key="stat.label"
            v-reveal="{ variant: 'zoom-in', delay: idx * 70 }"
            class="rounded-2xl border border-primary/25 bg-surface-card p-6 text-center light:shadow-[0_6px_22px_rgba(28,23,18,0.06)]"
          >
            <p class="font-display text-4xl tracking-wide text-gold-text sm:text-5xl">
              <AnimatedCounter :value="stat.value" :suffix="stat.suffix" />
            </p>
            <p class="mt-2 text-xs font-medium text-ink-muted/80 sm:text-sm">
              {{ stat.label }}
            </p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
