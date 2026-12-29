import { computed, ref, toValue, type Component, type MaybeRefOrGetter } from 'vue';
import type { RouteLocationRaw } from 'vue-router';
import { File, Folder, Globe } from '@lucide/vue';
import { chapitresDe, useChapitres } from '@/composables/useChapitres';
import { useEncyclopedie } from '@/composables/useEncyclopedie';
import { useOeuvres } from '@/composables/useOeuvres';
import { normaliser, ORDRE_TYPES, TYPES_FICHE } from '@/lib/encyclopedie';

export interface ResultatRecherche {
  id: string;
  titre: string;
  // Texte secondaire, par exemple l'œuvre d'un chapitre.
  detail: string | null;
  to: RouteLocationRaw;
}

export interface CategorieRecherche {
  label: string;
  icone: Component;
  resultats: ResultatRecherche[];
}

// Garde les éléments dont le titre ou la description contient le terme, titres d'abord.
function filtrer<T>(
  elements: readonly T[],
  terme: string,
  champs: (element: T) => { titre: string; description: string | null },
): T[] {
  const parTitre: T[] = [];
  const parDescription: T[] = [];
  for (const element of elements) {
    const { titre, description } = champs(element);
    if (normaliser(titre).includes(terme)) parTitre.push(element);
    else if (description && normaliser(description).includes(terme)) parDescription.push(element);
  }
  return [...parTitre, ...parDescription];
}

// Recherche globale, dans les listes déjà partagées avec la sidebar et les pages.
export function useRecherche(recherche: MaybeRefOrGetter<string>) {
  const { oeuvres, fetchOeuvres } = useOeuvres();
  const { univers, fiches, fetchEncyclopedie } = useEncyclopedie();

  const loading = ref(false);
  const terme = computed(() => normaliser(toValue(recherche).trim()));

  // Le backend ne liste les chapitres que par œuvre : une requête par œuvre pas encore chargée.
  async function chargerChapitres() {
    await fetchOeuvres();
    await Promise.all(
      oeuvres.value
        .filter((o) => chapitresDe(o.id)?.status !== 'ready')
        .map((o) => useChapitres(o.id).fetchChapitres()),
    );
  }

  async function charger() {
    if (loading.value) return;
    loading.value = true;
    try {
      await Promise.all([chargerChapitres(), fetchEncyclopedie()]);
    } finally {
      loading.value = false;
    }
  }

  const chapitresEnErreur = computed(() =>
    oeuvres.value.some((o) => chapitresDe(o.id)?.status === 'error'),
  );

  // Uniquement les catégories qui ont des résultats.
  const categories = computed<CategorieRecherche[]>(() => {
    const t = terme.value;
    if (!t) return [];

    const chapitres = oeuvres.value.flatMap((oeuvre) =>
      (chapitresDe(oeuvre.id)?.chapitres ?? []).map((chapitre) => ({ chapitre, oeuvre })),
    );
    const parNom = (e: { nom: string; descriptionSuccincte: string | null }) => ({
      titre: e.nom,
      description: e.descriptionSuccincte,
    });

    return [
      {
        label: 'Œuvres',
        icone: Folder,
        resultats: filtrer(oeuvres.value, t, (o) => ({
          titre: o.titre,
          description: o.resume,
        })).map((o) => ({
          id: o.id,
          titre: o.titre,
          detail: o.resume,
          to: { name: 'oeuvre-detail', params: { id: o.id } },
        })),
      },
      {
        label: 'Chapitres',
        icone: File,
        resultats: filtrer(chapitres, t, ({ chapitre }) => ({
          titre: chapitre.titre,
          description: chapitre.resume,
        })).map(({ chapitre, oeuvre }) => ({
          id: chapitre.id,
          titre: chapitre.titre,
          detail: oeuvre.titre,
          to: { name: 'chapitre-edition', params: { id: oeuvre.id, chapitreId: chapitre.id } },
        })),
      },
      {
        label: 'Univers',
        icone: Globe,
        resultats: filtrer(univers.value, t, parNom).map((u) => ({
          id: u.id,
          titre: u.nom,
          detail: u.descriptionSuccincte,
          to: { name: 'univers-detail', params: { id: u.id } },
        })),
      },
      ...ORDRE_TYPES.map((type) => ({
        label: TYPES_FICHE[type].pluriel,
        icone: TYPES_FICHE[type].icone,
        resultats: filtrer(
          fiches.value.filter((f) => f.typeFiche === type),
          t,
          parNom,
        ).map((f) => ({
          id: f.id,
          titre: f.nom,
          detail: f.descriptionSuccincte,
          to: { name: 'fiche-detail', params: { id: f.id } },
        })),
      })),
    ].filter((categorie) => categorie.resultats.length);
  });

  return { terme, categories, loading, chapitresEnErreur, charger };
}
