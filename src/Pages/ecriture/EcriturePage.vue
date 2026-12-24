<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue';
import { onBeforeRouteLeave, onBeforeRouteUpdate, RouterLink, useRouter } from 'vue-router';
import { useEventListener } from '@vueuse/core';
import { ArrowLeft, Check, ListTree, Maximize2, Minimize2, PenLine } from '@lucide/vue';
import { toast } from 'vue-sonner';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useSidebar } from '@/components/ui/sidebar';
import type { Scene } from '@/schemas/sceneSchema';
import { useGetChapitreById } from '@/api/chapitre/useGetChapitreById';
import { TITRE_PAR_DEFAUT, useEcriture } from '@/composables/useEcriture';
import { formatMots } from '@/lib/mots';
import SceneDeleteDialog from '@/Pages/ecriture/SceneDeleteDialog.vue';
import SceneEditeur from '@/Pages/ecriture/SceneEditeur.vue';
import SceneNavigateur from '@/Pages/ecriture/SceneNavigateur.vue';

// id = œuvre ; sceneId absent = première scène du chapitre.
const props = defineProps<{ id: string; chapitreId: string; sceneId?: string }>();

const router = useRouter();
const {
  scenes,
  revision,
  etat,
  charger,
  modifier,
  enregistrer,
  garderBrouillons,
  creer,
  supprimer,
  deplacer,
} = useEcriture();

const chapitreTitre = ref('');
const status = ref<'loading' | 'ready' | 'error'>('loading');

watch(
  () => props.chapitreId,
  async (id) => {
    const estActuel = () => id === props.chapitreId;
    status.value = 'loading';
    try {
      const [chapitre] = await Promise.all([useGetChapitreById(id), charger(id, estActuel)]);
      if (!estActuel()) return;
      chapitreTitre.value = chapitre.titre;
      status.value = 'ready';
    } catch {
      if (estActuel()) status.value = 'error';
    }
  },
  { immediate: true },
);

const active = computed(() => scenes.value.find((s) => s.id === props.sceneId) ?? scenes.value[0]);

const editeur = useTemplateRef<{ focus: () => void }>('editeur');
const panneauOuvert = ref(false);

async function ouvrir(sceneId?: string) {
  panneauOuvert.value = false;
  // replace : le bouton Précédent du navigateur revient au chapitre, pas à la scène d'avant.
  await router.replace({
    name: 'ecriture',
    params: { id: props.id, chapitreId: props.chapitreId, sceneId },
  });
}

const creating = ref(false);

async function nouvelleScene() {
  creating.value = true;
  try {
    const scene = await creer(props.chapitreId);
    await ouvrir(scene.id);
    await nextTick();
    editeur.value?.focus();
  } catch {
    // Erreur déjà signalée par un toast.
  } finally {
    creating.value = false;
  }
}

// --- Suppression ---

const deleteDialogOpen = ref(false);
const sceneToDelete = ref<Scene | null>(null);

function askDelete(scene: Scene) {
  panneauOuvert.value = false;
  sceneToDelete.value = scene;
  deleteDialogOpen.value = true;
}

// Ouvre ensuite la scène voisine plutôt que de revenir au début du chapitre.
async function supprimerScene(id: string) {
  const index = scenes.value.findIndex((s) => s.id === id);
  await supprimer(id);
  await ouvrir((scenes.value[index] ?? scenes.value[index - 1])?.id);
}

// --- Titre ---

function onTitre(event: Event) {
  if (active.value) modifier(active.value.id, { titre: (event.target as HTMLInputElement).value });
}

function onTitreBlur() {
  if (active.value && !active.value.titre.trim()) {
    modifier(active.value.id, { titre: TITRE_PAR_DEFAUT });
  }
}

// --- Mode concentration : masque la sidebar et la liste des scènes ---

const { open: sidebarOpen, setOpen } = useSidebar();
const concentration = ref(false);
let sidebarAvant = false;

function toggleConcentration() {
  concentration.value = !concentration.value;
  if (concentration.value) {
    sidebarAvant = sidebarOpen.value;
    setOpen(false);
  } else {
    setOpen(sidebarAvant);
  }
}

onBeforeUnmount(() => {
  if (concentration.value) setOpen(sidebarAvant);
});

// --- Enregistrement ---

useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault();
    void enregistrer();
  }
});

// Enregistre avant de quitter le chapitre ; en cas d'échec, le texte reste en brouillon local.
async function avantDeQuitter(): Promise<boolean> {
  if (await enregistrer()) return true;
  if (garderBrouillons()) {
    toast.warning("Votre texte n'a pas pu être enregistré", {
      description: 'Il est gardé sur cet appareil et sera récupéré en rouvrant ce chapitre.',
    });
    return true;
  }
  return window.confirm("Votre texte n'a pas pu être enregistré et sera perdu. Quitter ?");
}

onBeforeRouteLeave(avantDeQuitter);
onBeforeRouteUpdate((to) => to.params.chapitreId === props.chapitreId || avantDeQuitter());
</script>

<template>
  <div class="w-full p-3 sm:p-4 md:px-6">
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Button variant="ghost" size="sm" as-child>
        <RouterLink :to="{ name: 'chapitre-edition', params: { id, chapitreId } }">
          <ArrowLeft data-icon="inline-start" />
          Retour au chapitre
        </RouterLink>
      </Button>
      <Button
        v-if="scenes.length"
        variant="outline"
        size="sm"
        class="lg:hidden"
        @click="panneauOuvert = true"
      >
        <ListTree data-icon="inline-start" />
        Scènes
      </Button>

      <div
        v-if="active"
        role="status"
        class="text-muted-foreground ml-auto flex items-center gap-2 text-sm"
      >
        <template v-if="etat === 'erreur'">
          <span class="text-destructive">Non enregistré</span>
          <Button variant="outline" size="sm" @click="enregistrer">Réessayer</Button>
        </template>
        <template v-else-if="etat === 'enregistre'"><Check class="size-4" /> Enregistré</template>
        <template v-else>Enregistrement…</template>
      </div>
    </div>

    <p v-if="status === 'loading'" class="text-muted-foreground">Chargement…</p>

    <p v-else-if="status === 'error'" class="text-muted-foreground">
      Ce chapitre est introuvable ou n'a pas pu être chargé.
    </p>

    <div
      v-else-if="!active"
      class="mx-auto grid max-w-md justify-items-center gap-4 py-24 text-center"
    >
      <PenLine class="text-muted-foreground size-10" />
      <h1 class="text-xl font-semibold">{{ chapitreTitre }}</h1>
      <p class="text-muted-foreground">
        Un chapitre s'écrit scène par scène. Créez la première pour commencer.
      </p>
      <Button :disabled="creating" @click="nouvelleScene">Écrire la première scène</Button>
    </div>

    <div v-else class="flex items-start gap-8">
      <aside
        v-if="!concentration"
        class="sticky top-[calc(var(--header-height)+1rem)] hidden max-h-[calc(100svh-var(--header-height)-2rem)] w-60 shrink-0 overflow-y-auto p-1 lg:block"
      >
        <p class="mb-3 truncate px-3 font-semibold" :title="chapitreTitre">{{ chapitreTitre }}</p>
        <SceneNavigateur
          :scenes="scenes"
          :active-id="active.id"
          :creating="creating"
          @select="ouvrir"
          @create="nouvelleScene"
          @move="deplacer"
          @delete="askDelete"
        />
      </aside>

      <article class="mx-auto w-full max-w-3xl min-w-0">
        <input
          :value="active.titre"
          maxlength="255"
          aria-label="Titre de la scène"
          placeholder="Titre de la scène"
          class="placeholder:text-muted-foreground mb-2 w-full bg-transparent text-2xl font-semibold outline-none"
          @input="onTitre"
          @blur="onTitreBlur"
          @keydown.enter.prevent="editeur?.focus()"
        />
        <SceneEditeur
          ref="editeur"
          :key="`${active.id}-${revision}`"
          :contenu="active.contenu"
          @update="modifier(active.id, $event)"
        >
          <template #actions>
            <span class="text-muted-foreground px-2 text-sm tabular-nums">
              {{ formatMots(active.nbMots) }}
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              :aria-pressed="concentration"
              aria-label="Mode concentration"
              :title="concentration ? 'Quitter le mode concentration' : 'Mode concentration'"
              @click="toggleConcentration"
            >
              <Minimize2 v-if="concentration" />
              <Maximize2 v-else />
            </Button>
          </template>
        </SceneEditeur>
      </article>
    </div>

    <!-- Petit écran : la liste des scènes s'ouvre dans un panneau. -->
    <Sheet v-model:open="panneauOuvert">
      <SheetContent side="left">
        <SheetHeader>
          <SheetTitle>{{ chapitreTitre }}</SheetTitle>
          <SheetDescription>Choisissez la scène à écrire.</SheetDescription>
        </SheetHeader>
        <div class="overflow-y-auto px-3 pb-4">
          <SceneNavigateur
            :scenes="scenes"
            :active-id="active?.id"
            :creating="creating"
            @select="ouvrir"
            @create="nouvelleScene"
            @move="deplacer"
            @delete="askDelete"
          />
        </div>
      </SheetContent>
    </Sheet>

    <SceneDeleteDialog
      v-model:open="deleteDialogOpen"
      :scene="sceneToDelete"
      :supprimer="supprimerScene"
    />
  </div>
</template>
