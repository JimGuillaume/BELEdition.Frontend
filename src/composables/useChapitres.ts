import { computed, reactive, toValue, type MaybeRefOrGetter } from 'vue';
import type { Chapitre } from '@/schemas/chapitreSchema';
import { useGetChapitresByOeuvreId } from '@/api/chapitre/useGetChapitresByOeuvreId';

interface ChapitresOeuvre {
  chapitres: Chapitre[];
  status: 'loading' | 'ready' | 'error';
}

// Chapitres par œuvre, partagés entre la sidebar et la page de l'œuvre : une création,
// une modification ou une suppression est visible partout.
const parOeuvre = reactive(new Map<string, ChapitresOeuvre>());
const pending = new Map<string, Promise<void>>();

// Même tri que le backend (ORDER BY Ordre, DateCreation).
const comparer = (a: Chapitre, b: Chapitre) =>
  a.ordre - b.ordre || Date.parse(a.dateCreation) - Date.parse(b.dateCreation);

// Lecture réactive, pour parcourir les chapitres de plusieurs œuvres (recherche).
export const chapitresDe = (oeuvreId: string) => parOeuvre.get(oeuvreId);

export function useChapitres(oeuvreId: MaybeRefOrGetter<string>) {
  const entry = computed(() => parOeuvre.get(toValue(oeuvreId)));

  // Une liste déjà chargée reste affichée pendant son actualisation, ou si celle-ci échoue.
  function fetchChapitres(): Promise<void> {
    const id = toValue(oeuvreId);
    const enCours = pending.get(id);
    if (enCours) return enCours;

    const request = (async () => {
      const dejaCharge = parOeuvre.get(id)?.status === 'ready';
      if (!dejaCharge) parOeuvre.set(id, { chapitres: [], status: 'loading' });
      try {
        parOeuvre.set(id, { chapitres: await useGetChapitresByOeuvreId(id), status: 'ready' });
      } catch {
        // Erreur déjà signalée par un toast dans useGetChapitresByOeuvreId.
        if (!dejaCharge) parOeuvre.set(id, { chapitres: [], status: 'error' });
      } finally {
        pending.delete(id);
      }
    })();
    pending.set(id, request);
    return request;
  }

  // Sans effet si la liste n'est pas encore chargée : le prochain fetch contiendra le chapitre.
  function upsertChapitre(chapitre: Chapitre) {
    const current = entry.value;
    if (current?.status !== 'ready') return;
    current.chapitres = [...current.chapitres.filter((c) => c.id !== chapitre.id), chapitre].sort(
      comparer,
    );
  }

  function removeChapitre(id: string) {
    const current = entry.value;
    if (current) current.chapitres = current.chapitres.filter((c) => c.id !== id);
  }

  return {
    chapitres: computed(() => entry.value?.chapitres ?? []),
    status: computed(() => entry.value?.status ?? 'loading'),
    fetchChapitres,
    upsertChapitre,
    removeChapitre,
  };
}
