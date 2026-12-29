import { computed, reactive, toValue, type MaybeRefOrGetter } from 'vue';
import type { Scene } from '@/schemas/sceneSchema';
import { useGetScenesByChapitreId } from '@/api/scene/useGetScenesByChapitreId';

// Sans le texte : ces listes ne servent qu'à la navigation.
export type SceneResume = Pick<Scene, 'id' | 'titre' | 'nbMots'>;

// Scènes par chapitre, partagées entre la sidebar et la page de l'œuvre.
const parChapitre = reactive(new Map<string, SceneResume[]>());
const pending = new Map<string, Promise<void>>();

const resumer = ({ id, titre, nbMots }: SceneResume): SceneResume => ({ id, titre, nbMots });

// Appelé par la page d'écriture : sa liste est plus récente qu'une requête encore en cours.
export function publierScenes(chapitreId: string, scenes: SceneResume[]) {
  pending.delete(chapitreId);
  parChapitre.set(chapitreId, scenes.map(resumer));
}

export function useScenes(chapitreId: MaybeRefOrGetter<string>) {
  // Une liste déjà chargée reste affichée pendant son actualisation, ou si celle-ci échoue.
  function fetchScenes(): Promise<void> {
    const id = toValue(chapitreId);
    const enCours = pending.get(id);
    if (enCours) return enCours;

    const request: Promise<void> = useGetScenesByChapitreId(id)
      .then((scenes) => {
        if (pending.get(id) === request) parChapitre.set(id, scenes.map(resumer));
      })
      .catch(() => {
        // Erreur déjà signalée par un toast dans useGetScenesByChapitreId.
      })
      .finally(() => {
        if (pending.get(id) === request) pending.delete(id);
      });
    pending.set(id, request);
    return request;
  }

  return {
    scenes: computed(() => parChapitre.get(toValue(chapitreId)) ?? []),
    fetchScenes,
  };
}
