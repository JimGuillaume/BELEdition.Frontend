<script setup lang="ts">
import { computed } from 'vue';
import { cn } from 'cn';
import { STATUTS, type StatutCode } from '@/lib/statuts';

// Badge coloré de statut (F-MET-02). compact : lettre seule (arborescence, listes serrées),
// le libellé reste lisible par les lecteurs d'écran et au survol.
const props = defineProps<{ statut: StatutCode; compact?: boolean; class?: string }>();

const statut = computed(() => STATUTS[props.statut]);
</script>

<template>
  <span :class="
      cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
        statut.classe,
        props.class,
      )
    "
        :title="statut.libelle">
    <span class="font-semibold" aria-hidden="true">{{ props.statut }}</span>
    <span :class="compact ? 'sr-only' : ''">{{ statut.libelle }}</span>
  </span>
</template>
