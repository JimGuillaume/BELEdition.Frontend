<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useEventListener } from '@vueuse/core';
import { Search } from '@lucide/vue';
import { ListboxFilter } from 'reka-ui';
import AppRechercheResultats from '@/components/layout/AppRechercheResultats.vue';
import { Button } from '@/components/ui/button';
import { CommandDialog } from '@/components/ui/command';
import { InputGroup, InputGroupAddon } from '@/components/ui/input-group';
import { lienResultat, useRecherche } from '@/composables/useRecherche';
import type { ResultatRecherche } from '@/schemas/rechercheSchema';

const router = useRouter();

const open = ref(false);
const recherche = ref('');
const { terme, categories, status } = useRecherche(recherche);

watch(open, (ouvert) => {
  if (ouvert) recherche.value = '';
});

useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    open.value = !open.value;
  }
});

function onEntree(event: KeyboardEvent) {
  if (status.value === 'loading') event.stopPropagation();
}

async function ouvrir(resultat: ResultatRecherche) {
  open.value = false;
  await router.push(lienResultat(resultat));
}
</script>

<template>
  <!-- Icône seule tant que la barre manque de place -->
  <Button
    variant="outline"
    size="sm"
    class="text-muted-foreground lg:w-56 lg:justify-start xl:w-72"
    aria-label="Rechercher"
    aria-keyshortcuts="Control+K Meta+K"
    @click="open = true"
  >
    <Search />
    <span class="hidden lg:inline">Rechercher…</span>
    <kbd class="ml-auto hidden font-sans text-xs lg:inline">Ctrl K</kbd>
  </Button>

  <CommandDialog
    v-model:open="open"
    title="Rechercher"
    description="Rechercher une œuvre, un chapitre, un univers ou une fiche."
    class="top-[15%] sm:max-w-lg"
  >
    <!-- Pas de CommandInput : son filtre ignore les éléments chargés après la saisie.
         Le filtrage est fait par le backend.
         Entrée est ignorée pendant le chargement : la liste est encore celle de la saisie précédente. -->
    <div class="p-1 pb-0" @keydown.enter.capture="onEntree">
      <InputGroup class="bg-input/30 h-9">
        <ListboxFilter
          v-model="recherche"
          auto-focus
          maxlength="255"
          data-slot="input-group-control"
          placeholder="Œuvre, chapitre, univers, personnage…"
          aria-label="Rechercher"
          class="w-full min-w-0 bg-transparent text-base outline-hidden md:text-sm"
        />
        <InputGroupAddon>
          <Search class="size-4 shrink-0 opacity-50" />
        </InputGroupAddon>
      </InputGroup>
    </div>

    <AppRechercheResultats :categories="categories" @select="ouvrir" />

    <div role="status" class="text-muted-foreground text-center text-sm">
      <p v-if="!terme" class="py-6">Saisissez un titre ou un nom.</p>
      <p v-else-if="status === 'loading'" class="py-3">Recherche…</p>
      <p v-else-if="status === 'error'" class="py-6">
        La recherche a échoué. Veuillez réessayer plus tard.
      </p>
      <p v-else-if="!categories.length" class="py-6">Aucun résultat.</p>
    </div>
  </CommandDialog>
</template>
