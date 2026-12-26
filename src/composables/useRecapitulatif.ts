import { ref, watch, type Ref } from 'vue';
import type { StatutCode } from '@/lib/statuts';

// Une ligne du tableau récapitulatif de l'œuvre active :
// un chapitre ou une scène, avec les fiches et univers qui lui sont liés.
export interface RecapLigne {
  id: string;
  type: 'chapitre' | 'scene';
  // Titre du chapitre parent (scènes) ; null pour un chapitre.
  chapitre: string | null;
  titre: string;
  resume: string | null;
  statut: StatutCode;
  personnages: string[];
  objets: string[];
  lieux: string[];
  evenements: string[];
  univers: string[];
}

// Charge les lignes du tableau pour l'œuvre donnée.
// TODO : les endpoints Chapitre (branche feature/chapitre-*), Scène et Fiche_* ne sont pas encore sur main. Brancher ici useGetChapitresByOeuvreId puis les scènes et fiches liées la page n'a pas à changer.
async function chargerLignes(_oeuvreId: string): Promise<RecapLigne[]> {
  return [];
}

export function useRecapitulatif(oeuvreId: Readonly<Ref<string | null>>) {
  const lignes = ref<RecapLigne[]>([]);
  const loading = ref(false);

  watch(
    oeuvreId,
    async (id, _old, onCleanup) => {
      let annule = false;
      onCleanup(() => (annule = true));
      lignes.value = [];
      if (!id) return;
      loading.value = true;
      try {
        const resultat = await chargerLignes(id);
        if (!annule) lignes.value = resultat;
      } finally {
        if (!annule) loading.value = false;
      }
    },
    { immediate: true },
  );

  return { lignes, loading };
}
