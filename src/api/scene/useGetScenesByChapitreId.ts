import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { SceneSchema, type Scene } from '@/schemas/sceneSchema.ts';

// Scènes triées par le backend (ORDER BY Ordre, DateCreation).
export async function useGetScenesByChapitreId(chapitreId: string): Promise<Scene[]> {
  try {
    const response = await api.get(`api/scene/chapitre/${chapitreId}`);
    return SceneSchema.array().parse(response.data);
  } catch (error) {
    toast.error('Impossible de charger les scènes', {
      // Même id : un seul toast quand les scènes de plusieurs chapitres échouent ensemble.
      id: 'scenes-chargement',
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
