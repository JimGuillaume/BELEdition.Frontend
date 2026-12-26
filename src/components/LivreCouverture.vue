<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { cn } from 'cn';
import { couleurReliure } from '@/composables/useReliures';

// Couverture d'une œuvre : son image, ou à défaut une reliure générée à partir du titre.
const props = defineProps<{
  titre: string;
  image?: string | null;
  // Décrit l'image pour les lecteurs d'écran ; par défaut « Couverture de … ».
  alt?: string;
  // Choisit la couleur de la reliure : l'id de l'œuvre, pour qu'elle ne change pas avec le titre.
  cle?: string;
  class?: string;
}>();

// Image introuvable : on affiche la reliure plutôt qu'une icône d'image cassée.
const enErreur = ref(false);
watch(
  () => props.image,
  () => (enErreur.value = false),
);

const couleur = computed(() => couleurReliure(props.cle));
</script>

<template>
  <div :class="
      cn(
        'relative isolate aspect-2/3 overflow-hidden rounded-l-sm rounded-r-lg shadow-md ring-1 ring-black/10 dark:ring-white/15',
        props.class,
      )
    ">
    <img v-if="image && !enErreur"
         :src="image"
         :alt="alt ?? `Couverture de ${titre}`"
         class="size-full object-cover"
         loading="lazy"
         @error="enErreur = true" />
    <!-- aria-hidden : le titre est toujours écrit à côté de la couverture. -->
    <div v-else
         aria-hidden="true"
         class="@container size-full text-[#F5F0E8]"
         :style="{ backgroundColor: couleur }">
      <div class="flex size-full flex-col items-center justify-between py-[12%] pr-[10%] pl-[16%]">
        <span lang="fr"
              class="font-livre line-clamp-6 w-full border-y border-current/40 py-[8%] text-center text-[clamp(0.7rem,10cqi,1.75rem)] leading-tight font-semibold wrap-break-word hyphens-auto">
          {{ titre }}
        </span>
        <!-- Plume du logo -->
        <svg viewBox="250 72 150 230" class="h-[14cqi] w-auto fill-current opacity-80">
          <path d="M392 80 C318 86 270 144 262 224 L258 294 L282 238 C300 230 314 220 326 208 L312 200 C330 194 346 182 358 166 L342 162 C372 142 388 114 392 80 Z" />
        </svg>
      </div>
    </div>
    <!-- Pli du dos du livre -->
    <div aria-hidden="true"
         class="pointer-events-none absolute inset-y-0 left-0 w-[7%] bg-linear-to-r from-black/25 via-white/15 to-black/20" />
  </div>
</template>
