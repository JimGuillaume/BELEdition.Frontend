<script setup lang="ts">
import { watch } from 'vue';
import { injectListboxRootContext } from 'reka-ui';
import { CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import type { CategorieRecherche } from '@/composables/useRecherche';
import type { ResultatRecherche } from '@/schemas/rechercheSchema';

const props = defineProps<{ categories: CategorieRecherche[] }>();
const emit = defineEmits<{ select: [resultat: ResultatRecherche] }>();

// reka-ui ne sélectionne le premier élément qu'à la frappe, or les résultats arrivent après :
// sans cela, Entrée n'ouvrirait rien.
const { highlightFirstItem } = injectListboxRootContext();
watch(() => props.categories, highlightFirstItem);
</script>

<template>
  <CommandList class="max-h-[60svh]">
    <CommandGroup v-for="categorie in categories" :key="categorie.type" :heading="categorie.label">
      <CommandItem
        v-for="resultat in categorie.resultats"
        :key="resultat.id"
        :value="resultat.id"
        @select="emit('select', resultat)"
      >
        <component :is="categorie.icone" />
        <div class="min-w-0 flex-1">
          <p class="truncate">{{ resultat.titre }}</p>
          <p v-if="resultat.detail" class="text-muted-foreground truncate text-xs">
            {{ resultat.detail }}
          </p>
        </div>
      </CommandItem>
    </CommandGroup>
  </CommandList>
</template>
