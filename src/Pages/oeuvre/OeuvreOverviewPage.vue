<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { BookOpen, Plus, Settings, Trash } from '@lucide/vue';
import LivreCouverture from '@/components/LivreCouverture.vue';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateOeuvre } from '@/lib/dates';
import type { Oeuvre } from '@/schemas/oeuvreSchema';
import { useOeuvres } from '@/composables/useOeuvres';
import OeuvreDeleteDialog from '@/Pages/oeuvre/OeuvreOverview/OeuvreDeleteDialog.vue';

const { oeuvres, loading, fetchOeuvres, removeOeuvre } = useOeuvres();

onMounted(fetchOeuvres);

// Une seule boîte de dialogue pour toute la grille. On ne remet pas oeuvreToDelete à null
// à la fermeture pour que le titre reste affiché pendant l'animation de sortie.
const deleteDialogOpen = ref(false);
const oeuvreToDelete = ref<Oeuvre | null>(null);

function askDelete(oeuvre: Oeuvre) {
  oeuvreToDelete.value = oeuvre;
  deleteDialogOpen.value = true;
}

// Boutons posés sur l'image : fond sombre translucide pour rester lisibles quelle que soit la couverture.
const overlayButton =
  'bg-black/55 text-white backdrop-blur-sm hover:bg-black/75 hover:text-white dark:hover:bg-black/75';
</script>

<template>
  <main class="mx-auto w-full max-w-7xl p-3 sm:p-4 md:p-6">
    <div class="mb-4 flex items-center justify-between gap-3 sm:mb-6">
      <h1 class="text-xl font-semibold sm:text-2xl">
        Mes œuvres
        <span v-if="oeuvres.length" class="text-muted-foreground font-normal tabular-nums">
          ({{ oeuvres.length }})
        </span>
      </h1>
      <Button as-child>
        <RouterLink :to="{ name: 'oeuvre-nouvelle' }">
          <Plus data-icon="inline-start" />
          Nouvelle œuvre
        </RouterLink>
      </Button>
    </div>

    <!--
      auto-fill + minmax : le nombre de colonnes suit la largeur réellement disponible
      (sidebar ouverte ou non) — 2 colonnes sur mobile, puis autant que la place le permet.
    -->
    <ul class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,8.5rem),1fr))] gap-x-4 gap-y-6 sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] sm:gap-x-6 sm:gap-y-8">
      <template v-if="loading && !oeuvres.length">
        <li v-for="n in 8" :key="n"><Skeleton class="aspect-2/3 rounded-lg" /></li>
      </template>

      <li v-for="oeuvre in oeuvres" :key="oeuvre.id" class="group relative">
        <LivreCouverture :titre="oeuvre.titre"
                         :cle="oeuvre.id"
                         :image="oeuvre.couverturePremiere"
                         class="group-has-[a:focus-visible]:ring-primary transition duration-200 group-hover:shadow-xl group-has-[a:focus-visible]:ring-2 motion-safe:group-hover:-translate-y-1" />

        <h2 class="mt-3 line-clamp-2 text-sm font-semibold wrap-break-word" :title="oeuvre.titre">
          <!--
            Lien « étiré » : son ::after couvre toute la carte, ce qui la rend cliquable
            sans imbriquer le bouton Supprimer dans un lien
          -->
          <RouterLink :to="{ name: 'oeuvre-detail', params: { id: oeuvre.id } }"
                      class="outline-none after:absolute after:inset-0">
            {{ oeuvre.titre }}
          </RouterLink>
        </h2>
        <p class="text-muted-foreground mt-0.5 text-xs">{{ formatDateOeuvre(oeuvre) }}</p>

        <!--
          Après le lien : restent cliquables au-dessus de lui. À la souris, ils n'apparaissent
          qu'au survol ou au clavier, sur écran tactile, ils sont toujours visibles
        -->
        <div class="absolute top-2 right-2 z-10 flex gap-1 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0">
          <Button variant="ghost"
                  size="icon-sm"
                  as-child
                  :class="overlayButton"
                  :aria-label="`Paramètres de ${oeuvre.titre}`"
                  title="Paramètres">
            <RouterLink :to="{ name: 'oeuvre-parametres', params: { id: oeuvre.id } }">
              <Settings />
            </RouterLink>
          </Button>
          <Button variant="ghost"
                  size="icon-sm"
                  :class="[overlayButton, 'hover:bg-destructive dark:hover:bg-destructive']"
                  :aria-label="`Supprimer ${oeuvre.titre}`"
                  title="Supprimer"
                  @click="askDelete(oeuvre)">
            <Trash />
          </Button>
        </div>
      </li>
    </ul>

    <div v-if="!loading && !oeuvres.length"
         class="text-muted-foreground flex flex-col items-center gap-4 rounded-lg border border-dashed py-16 text-center text-sm">
      <BookOpen class="size-10 opacity-60" />
      <p>Aucune œuvre pour le moment.</p>
      <Button variant="outline" as-child>
        <RouterLink :to="{ name: 'oeuvre-nouvelle' }">
          <Plus data-icon="inline-start" />
          Créer ma première œuvre
        </RouterLink>
      </Button>
    </div>

    <OeuvreDeleteDialog v-model:open="deleteDialogOpen"
                        :oeuvre="oeuvreToDelete"
                        @deleted="removeOeuvre" />
  </main>
</template>
