import { computed, ref, toValue, watch, type Component, type MaybeRefOrGetter } from 'vue';
import type { RouteLocationRaw } from 'vue-router';
import { File, Folder, Globe } from '@lucide/vue';
import { useRechercher } from '@/api/recherche/useRechercher';
import { ORDRE_TYPES, TYPES_FICHE } from '@/lib/encyclopedie';
import type { ResultatRecherche, TypeResultat } from '@/schemas/rechercheSchema';

export interface CategorieRecherche {
  type: TypeResultat;
  label: string;
  icone: Component;
  resultats: ResultatRecherche[];
}

// Ordre d'affichage des catégories.
const CATEGORIES: Omit<CategorieRecherche, 'resultats'>[] = [
  { type: 'OEUVRE', label: 'Œuvres', icone: Folder },
  { type: 'CHAPITRE', label: 'Chapitres', icone: File },
  { type: 'UNIVERS', label: 'Univers', icone: Globe },
  ...ORDRE_TYPES.map((type) => ({
    type,
    label: TYPES_FICHE[type].pluriel,
    icone: TYPES_FICHE[type].icone,
  })),
];

export function lienResultat({ type, id, idOeuvre }: ResultatRecherche): RouteLocationRaw {
  switch (type) {
    case 'OEUVRE':
      return { name: 'oeuvre-detail', params: { id } };
    case 'CHAPITRE':
      return { name: 'chapitre-edition', params: { id: idOeuvre, chapitreId: id } };
    case 'UNIVERS':
      return { name: 'univers-detail', params: { id } };
    default:
      return { name: 'fiche-detail', params: { id } };
  }
}

const DELAI_SAISIE = 250;

// Recherche globale, faite par le backend pendant la saisie.
export function useRecherche(recherche: MaybeRefOrGetter<string>) {
  const terme = computed(() => toValue(recherche).trim());
  const resultats = ref<ResultatRecherche[]>([]);
  const status = ref<'loading' | 'ready' | 'error'>('ready');

  watch(terme, (valeur, _, onCleanup) => {
    if (!valeur) {
      resultats.value = [];
      status.value = 'ready';
      return;
    }

    // Les résultats précédents restent affichés en attendant, pour éviter un clignotement.
    status.value = 'loading';
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const trouves = await useRechercher(valeur, controller.signal);
        if (controller.signal.aborted) return;
        resultats.value = trouves;
        status.value = 'ready';
      } catch {
        // Requête annulée par une saisie plus récente : ce n'est pas une erreur.
        if (controller.signal.aborted) return;
        resultats.value = [];
        status.value = 'error';
      }
    }, DELAI_SAISIE);

    onCleanup(() => {
      clearTimeout(timer);
      controller.abort();
    });
  });

  // Uniquement les catégories qui ont des résultats.
  const categories = computed<CategorieRecherche[]>(() =>
    CATEGORIES.map((categorie) => ({
      ...categorie,
      resultats: resultats.value.filter((r) => r.type === categorie.type),
    })).filter((categorie) => categorie.resultats.length),
  );

  return { terme, categories, status };
}
