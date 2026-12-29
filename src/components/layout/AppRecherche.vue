<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useEventListener } from '@vueuse/core';
import { Search } from '@lucide/vue';
import { ListboxFilter } from 'reka-ui';
import { Button } from '@/components/ui/button';
import { CommandDialog, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { InputGroup, InputGroupAddon } from '@/components/ui/input-group';
import { useRecherche, type ResultatRecherche } from '@/composables/useRecherche';

const router = useRouter();

const open = ref(false);
const recherche = ref('');
const { terme, categories, loading, chapitresEnErreur, charger } = useRecherche(recherche);

watch(open, (ouvert) => {
  if (!ouvert) return;
  recherche.value = '';
  void charger();
});

useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    open.value = !open.value;
  }
});

async function ouvrir(resultat: ResultatRecherche) {
  open.value = false;
  await router.push(resultat.to);
}
</script>

<template>
  <!-- Icône seule tant que la barre manque de place -->
  <Button
    variant="outline"
    size="sm"
    class="text-muted-foreground lg:w-56 lg:justify-start"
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
         Le filtrage est fait par useRecherche. -->
    <div class="p-1 pb-0">
      <InputGroup class="bg-input/30 h-9">
        <ListboxFilter
          v-model="recherche"
          auto-focus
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

    <CommandList class="max-h-[60svh]">
      <CommandGroup
        v-for="categorie in categories"
        :key="categorie.label"
        :heading="categorie.label"
      >
        <CommandItem
          v-for="resultat in categorie.resultats"
          :key="resultat.id"
          :value="resultat.id"
          @select="ouvrir(resultat)"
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

    <div role="status" class="text-muted-foreground text-center text-sm">
      <p v-if="!terme" class="py-6">Saisissez un titre ou un nom.</p>
      <p v-else-if="loading" class="py-3">Chargement…</p>
      <template v-else>
        <p v-if="!categories.length" class="py-6">Aucun résultat.</p>
        <p v-if="chapitresEnErreur" class="py-3">Certains chapitres n'ont pas pu être chargés.</p>
      </template>
    </div>
  </CommandDialog>
</template>
