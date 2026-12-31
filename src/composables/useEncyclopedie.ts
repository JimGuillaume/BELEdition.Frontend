import { readonly, ref } from 'vue';
import type { Fiche, Univers } from '@/schemas/encyclopedieSchema';
import { useGetMesUnivers } from '@/api/univers/useGetMesUnivers';
import { useGetMesFiches } from '@/api/fiche/useGetMesFiches';
import { useAuth } from '@/composables/useAuth';

// Listes partagées entre la sidebar, l'encyclopédie, les formulaires et le profil :
// une création, une modification ou une suppression est visible partout.
const univers = ref<Univers[]>([]);
const fiches = ref<Fiche[]>([]);
const status = ref<'loading' | 'ready' | 'error'>('loading');
let proprietaire: string | null = null;
let pending: Promise<void> | null = null;

// Même tri que le backend (ORDER BY Nom).
const parNom = (a: { nom: string }, b: { nom: string }) => a.nom.localeCompare(b.nom, 'fr');

export function useEncyclopedie() {
  const { user } = useAuth();

  // Les listes déjà chargées restent affichées pendant leur actualisation, ou si celle-ci échoue.
  function fetchEncyclopedie(): Promise<void> {
    const id = user.value?.id ?? null;
    // Changement de compte sans rechargement : ne pas montrer les données du précédent.
    if (id !== proprietaire) {
      proprietaire = id;
      univers.value = [];
      fiches.value = [];
      status.value = 'loading';
      pending = null;
    }
    if (pending) return pending;

    const requete = (async () => {
      try {
        const [u, f] = await Promise.all([useGetMesUnivers(), useGetMesFiches()]);
        if (id !== proprietaire) return;
        univers.value = u;
        fiches.value = f;
        status.value = 'ready';
      } catch {
        // Erreur déjà signalée par un toast.
        if (id === proprietaire && status.value !== 'ready') status.value = 'error';
      }
    })().finally(() => {
      if (id === proprietaire) pending = null;
    });
    pending = requete;
    return requete;
  }

  function upsertUnivers(u: Univers) {
    univers.value = [...univers.value.filter((x) => x.id !== u.id), u].sort(parNom);
  }

  function removeUnivers(id: string) {
    univers.value = univers.value.filter((u) => u.id !== id);
  }

  function upsertFiche(f: Fiche) {
    fiches.value = [...fiches.value.filter((x) => x.id !== f.id), f].sort(parNom);
  }

  function removeFiche(id: string) {
    fiches.value = fiches.value.filter((f) => f.id !== id);
  }

  return {
    univers: readonly(univers),
    fiches: readonly(fiches),
    status: readonly(status),
    fetchEncyclopedie,
    upsertUnivers,
    removeUnivers,
    upsertFiche,
    removeFiche,
  };
}
