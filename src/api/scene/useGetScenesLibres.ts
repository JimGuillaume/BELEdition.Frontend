import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { SceneSchema, type Scene } from '@/schemas/sceneSchema.ts';

// Scènes de l'utilisateur connecté sans chapitre, la dernière modifiée en premier.
export async function useGetScenesLibres(): Promise<Scene[]> {
  try {
    const response = await api.get('api/scene/libres');
    return SceneSchema.array().parse(response.data);
  } catch (error) {
    toast.error('Impossible de charger vos scènes', {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
