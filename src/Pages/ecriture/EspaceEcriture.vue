<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue';
import { onBeforeRouteLeave, onBeforeRouteUpdate, RouterLink, useRouter } from 'vue-router';
import { useEventListener, useScrollLock } from '@vueuse/core';
import { ArrowLeft, BookOpen, Check, ListTree, Maximize2, Minimize2, PenLine } from '@lucide/vue';
import { toast } from 'vue-sonner';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import type { Scene } from '@/schemas/sceneSchema';
import { useGetChapitreById } from '@/api/chapitre/useGetChapitreById';
import { useAuth } from '@/composables/useAuth';
import { TITRE_PAR_DEFAUT, useEcriture } from '@/composables/useEcriture';
import { formatMots } from '@/lib/mots';
import SceneDeleteDialog from '@/Pages/ecriture/SceneDeleteDialog.vue';
import SceneEditeur from '@/Pages/ecriture/SceneEditeur.vue';
import SceneNavigateur from '@/Pages/ecriture/SceneNavigateur.vue';
import SceneRattacherDialog from '@/Pages/ecriture/SceneRattacherDialog.vue';

// Avec un chapitre : ses scènes ; sceneId absent = la première.
// Sans chapitre : les scènes libres de l'utilisateur ; sceneId absent = une page blanche.
const props = defineProps<{
  chapitre?: { id: string; oeuvreId: string };
  sceneId?: string;
}>();

const libre = computed(() => !props.chapitre);

const router = useRouter();
const {
  scenes,
  revision,
  etat,
  charger,
  pageBlanche,
  modifier,
  enregistrer,
  garderBrouillons,
  creer,
  supprimer,
  rattacher,
  deplacer,
} = useEcriture(useAuth().user.value?.id ?? '');

const titre = ref('');
const status = ref<'loading' | 'ready' | 'error'>('loading');

// Dernière page blanche ouverte ; reste affichée sans interruption une fois la scène créée.
const cleBlanche = ref('');

const active = computed(() => {
  const demandee = props.sceneId && scenes.value.find((s) => s.id === props.sceneId);
  if (demandee) return demandee;
  return libre.value ? scenes.value.find((s) => s.cle === cleBlanche.value) : scenes.value[0];
});

// Une page blanche n'apparaît dans la liste qu'une fois enregistrée.
const scenesListees = computed(() => scenes.value.filter((s) => !s.locale));

const editeur = useTemplateRef<{ focus: () => void }>('editeur');

async function focusTexte() {
  await nextTick();
  editeur.value?.focus();
}

watch(
  () => props.chapitre?.id,
  async (id) => {
    const estActuel = () => id === props.chapitre?.id;
    status.value = 'loading';
    try {
      const [chapitre] = await Promise.all([
        id ? useGetChapitreById(id) : null,
        charger(id ?? null, estActuel),
      ]);
      if (!estActuel()) return;
      titre.value = chapitre?.titre ?? 'Mes scènes libres';
      if (libre.value) cleBlanche.value = pageBlanche().cle;
      status.value = 'ready';
      // Accueil : on peut écrire tout de suite.
      if (active.value?.locale) await focusTexte();
    } catch {
      if (estActuel()) status.value = 'error';
    }
  },
  { immediate: true },
);

const panneauOuvert = ref(false);

async function ouvrir(sceneId?: string) {
  panneauOuvert.value = false;
  // replace : le bouton Précédent du navigateur quitte la page, sans repasser par chaque scène.
  await router.replace(
    props.chapitre
      ? {
          name: 'ecriture',
          params: { id: props.chapitre.oeuvreId, chapitreId: props.chapitre.id, sceneId },
        }
      : { name: 'accueil', params: { sceneId } },
  );
}

// Retour à /accueil depuis une scène libre (sidebar, logo…) : nouvelle page blanche.
watch(
  () => props.sceneId,
  (sceneId) => {
    if (!libre.value || sceneId || status.value !== 'ready') return;
    cleBlanche.value = pageBlanche().cle;
    void focusTexte();
  },
);

// Vrai pendant que l'on quitte la page : changer l'URL annulerait cette navigation.
let enPartance = false;

// La page blanche vient d'être créée : l'URL désigne maintenant cette scène.
watch(
  () => active.value && !active.value.locale && active.value.id,
  (id) => {
    if (libre.value && !enPartance && id && id !== props.sceneId) void ouvrir(id);
  },
);

const creating = ref(false);

async function nouvelleScene() {
  creating.value = true;
  try {
    if (props.chapitre) {
      const scene = await creer(props.chapitre.id);
      await ouvrir(scene.id);
    } else {
      // Une seule page blanche à la fois : la précédente doit d'abord être enregistrée.
      if (!(await enregistrer())) return;
      cleBlanche.value = pageBlanche().cle;
      await ouvrir();
    }
    await focusTexte();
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

// Ouvre ensuite la scène voisine du chapitre, ou une page blanche pour les scènes libres.
async function supprimerScene(id: string) {
  const index = scenes.value.findIndex((s) => s.id === id);
  await supprimer(id);
  if (libre.value) {
    cleBlanche.value = pageBlanche().cle;
    await ouvrir();
    return;
  }
  await ouvrir((scenes.value[index] ?? scenes.value[index - 1])?.id);
}

// --- Rattachement d'une scène libre à un chapitre ---

const rattacherDialogOpen = ref(false);

// Continue l'écriture au même endroit, mais dans le chapitre.
async function rattacherScene(oeuvreId: string, chapitreId: string) {
  if (!active.value) return;
  const { cle, id, titre } = active.value;
  await rattacher(cle, chapitreId);
  toast.success(`« ${titre.trim() || TITRE_PAR_DEFAUT} » a été rattachée au chapitre`);
  await router.push({ name: 'ecriture', params: { id: oeuvreId, chapitreId, sceneId: id } });
}

// --- Titre ---

function onTitre(event: Event) {
  if (active.value) modifier(active.value.cle, { titre: (event.target as HTMLInputElement).value });
}

function onTitreBlur() {
  if (active.value && !active.value.locale && !active.value.titre.trim()) {
    modifier(active.value.cle, { titre: TITRE_PAR_DEFAUT });
  }
}

// --- Mode concentration : la page recouvre tout l'écran (barre de menu, sidebar, scènes) ---

// La page défile alors dans son propre conteneur : on bloque le défilement derrière.
const concentration = useScrollLock(document.body);

function toggleConcentration() {
  concentration.value = !concentration.value;
}

useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  if (event.key === 'Escape') concentration.value = false;
});

onBeforeUnmount(() => (concentration.value = false));

// --- Enregistrement ---

useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault();
    void enregistrer();
  }
});

// Enregistre avant de quitter la page ; en cas d'échec, le texte reste en brouillon local.
async function avantDeQuitter(): Promise<boolean> {
  enPartance = true;
  if (await enregistrer()) return true;
  if (garderBrouillons()) {
    toast.warning("Votre texte n'a pas pu être enregistré", {
      description: 'Il est gardé sur cet appareil et sera récupéré en rouvrant cette page.',
    });
    return true;
  }
  enPartance = window.confirm("Votre texte n'a pas pu être enregistré et sera perdu. Quitter ?");
  return enPartance;
}

onBeforeRouteLeave(avantDeQuitter);
onBeforeRouteUpdate(async (to, from) => {
  if (to.params.chapitreId === from.params.chapitreId) return true;
  const ok = await avantDeQuitter();
  // Même page, autre chapitre : on ne la quitte pas vraiment.
  enPartance = false;
  return ok;
});
</script>

<template>
  <div class="bg-sidebar dark:bg-background w-full flex-1 sm:p-4 md:px-6"
       :class="{ 'fixed inset-0 z-50 overflow-y-auto sm:py-0 [--header-height:0px]': concentration }">
    <div v-if="!concentration" class="flex min-h-8 flex-wrap items-center gap-2 p-2 sm:mb-4 sm:p-0">
      <Button v-if="chapitre" variant="ghost" size="sm" as-child>
        <RouterLink :to="{
            name: 'chapitre-edition',
            params: { id: chapitre.oeuvreId, chapitreId: chapitre.id },
          }">
          <ArrowLeft data-icon="inline-start" />
          Retour au chapitre
        </RouterLink>
      </Button>
      <Button v-if="scenesListees.length"
              variant="outline"
              size="sm"
              class="lg:hidden"
              @click="panneauOuvert = true">
        <ListTree data-icon="inline-start" />
        Scènes
      </Button>
      <Button v-if="libre && active && !active.locale"
              variant="outline"
              size="sm"
              @click="rattacherDialogOpen = true">
        <BookOpen data-icon="inline-start" />
        Rattacher à un chapitre
      </Button>
    </div>

    <div v-if="status === 'loading'" role="status" class="flex items-start gap-8">
      <span class="sr-only">Chargement…</span>
      <div class="hidden w-60 shrink-0 gap-2 lg:grid">
        <Skeleton v-for="n in 4" :key="n" class="h-12" />
      </div>
      <Skeleton class="mx-auto h-[70vh] w-full max-w-3xl" />
    </div>

    <p v-else-if="status === 'error'" class="text-muted-foreground">
      {{
        libre
          ? "Vos scènes n'ont pas pu être chargées."
          : "Ce chapitre est introuvable ou n'a pas pu être chargé."
      }}
    </p>

    <div v-else-if="!active"
         class="mx-auto grid max-w-md justify-items-center gap-4 py-24 text-center">
      <PenLine class="text-muted-foreground size-10" />
      <h1 class="text-xl font-semibold">{{ titre }}</h1>
      <p class="text-muted-foreground">
        Un chapitre s'écrit scène par scène. Créez la première pour commencer.
      </p>
      <Button :disabled="creating" @click="nouvelleScene">Écrire la première scène</Button>
    </div>

    <div v-else class="flex items-start gap-8">
      <aside v-if="!concentration"
             class="sticky top-[calc(var(--header-height)+1rem)] hidden max-h-[calc(100svh-var(--header-height)-2rem)] w-60 shrink-0 overflow-y-auto p-1 lg:block">
        <p class="mb-3 truncate px-3 font-semibold" :title="titre">{{ titre }}</p>
        <SceneNavigateur :scenes="scenesListees"
                         :active-id="active.id"
                         :libre="libre"
                         :creating="creating"
                         @select="ouvrir"
                         @create="nouvelleScene"
                         @move="deplacer"
                         @delete="askDelete" />
      </aside>

      <article class="bg-card mx-auto w-full max-w-3xl min-w-0 px-4 pt-6 sm:rounded-lg sm:border sm:px-14 sm:pt-10 sm:shadow-sm">
        <input :value="active.titre"
               maxlength="255"
               aria-label="Titre de la scène"
               placeholder="Titre de la scène"
               class="placeholder:text-muted-foreground font-livre mb-3 w-full bg-transparent text-center text-2xl font-semibold outline-none sm:text-3xl"
               @input="onTitre"
               @blur="onTitreBlur"
               @keydown.enter.prevent="editeur?.focus()" />
        <SceneEditeur ref="editeur"
                      :key="`${active.cle}-${revision}`"
                      :contenu="active.contenu"
                      @update="modifier(active.cle, $event)">
          <template #actions>
            <Button variant="ghost"
                    size="icon-sm"
                    :aria-pressed="concentration"
                    aria-label="Mode concentration"
                    :title="concentration ? 'Quitter le mode concentration' : 'Mode concentration'"
                    @click="toggleConcentration">
              <Minimize2 v-if="concentration" />
              <Maximize2 v-else />
            </Button>
          </template>
        </SceneEditeur>

        <!-- Toujours visible en bas de la page : compteur de mots (F-MET-01) et enregistrement. -->
        <footer class="bg-card text-muted-foreground sticky bottom-0 -mx-4 flex min-h-11 items-center justify-between gap-2 border-t px-4 text-xs sm:-mx-14 sm:rounded-b-lg sm:px-14">
          <span class="tabular-nums">{{ formatMots(active.nbMots) }}</span>
          <div role="status" class="flex items-center gap-2">
            <template v-if="etat === 'erreur'">
              <span class="text-destructive">Non enregistré</span>
              <Button variant="outline" size="xs" @click="enregistrer">Réessayer</Button>
            </template>
            <template v-else-if="etat !== 'enregistre'">
              Enregistrement…
            </template>
            <template v-else-if="!active.locale">
              <Check class="size-3.5" /> Enregistré
            </template>
          </div>
        </footer>
      </article>
    </div>

    <!-- Petit écran : la liste des scènes s'ouvre dans un panneau. -->
    <Sheet v-model:open="panneauOuvert">
      <SheetContent side="left">
        <SheetHeader>
          <SheetTitle>{{ titre }}</SheetTitle>
          <SheetDescription>Choisissez la scène à écrire.</SheetDescription>
        </SheetHeader>
        <div class="overflow-y-auto px-3 pb-4">
          <SceneNavigateur :scenes="scenesListees"
                           :active-id="active?.id"
                           :libre="libre"
                           :creating="creating"
                           @select="ouvrir"
                           @create="nouvelleScene"
                           @move="deplacer"
                           @delete="askDelete" />
        </div>
      </SheetContent>
    </Sheet>

    <SceneRattacherDialog v-if="libre"
                          v-model:open="rattacherDialogOpen"
                          :rattacher="rattacherScene" />

    <SceneDeleteDialog v-model:open="deleteDialogOpen"
                       :scene="sceneToDelete"
                       :supprimer="supprimerScene" />
  </div>
</template>
