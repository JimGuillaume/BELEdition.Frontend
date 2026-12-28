<script setup lang="ts">
import { RouterLink } from 'vue-router';
import { ChevronRight } from '@lucide/vue';
import { TYPES_FICHE } from '@/lib/encyclopedie';
import type { Fiche } from '@/schemas/encyclopedieSchema';

// Liste de fiches cliquables, commune à l'encyclopédie et à la page d'un univers.
defineProps<{ fiches: readonly Fiche[] }>();
</script>

<template>
  <ul class="bg-card divide-y overflow-hidden rounded-lg border">
    <li v-for="fiche in fiches" :key="fiche.id">
      <RouterLink :to="{ name: 'fiche-detail', params: { id: fiche.id } }"
                  class="hover:bg-muted focus-visible:ring-ring flex items-center gap-3 px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-inset">
        <component :is="TYPES_FICHE[fiche.typeFiche].icone"
                   class="text-primary size-5 shrink-0"
                   aria-hidden="true" />
        <span class="min-w-0 flex-1">
          <span class="block truncate text-sm font-medium">{{ fiche.nom }}</span>
          <span v-if="fiche.descriptionSuccincte"
                class="text-muted-foreground block truncate text-xs">
            {{ fiche.descriptionSuccincte }}
          </span>
        </span>
        <span class="text-muted-foreground shrink-0 text-xs">
          {{ TYPES_FICHE[fiche.typeFiche].label }}
        </span>
        <ChevronRight class="text-muted-foreground size-4 shrink-0" />
      </RouterLink>
    </li>
  </ul>
</template>
