import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { SceneSchema, type Scene } from '@/schemas/sceneSchema.ts';

export async function useGetSceneById(id: string): Promise<Scene> {
  try {
    const response = await api.get(`api/scene/${id}`);
    return SceneSchema.parse(response.data);
  } catch (error) {
    toast.error('Impossible de charger la scène', {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
