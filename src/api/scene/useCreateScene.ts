import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { SceneSchema, type Scene, type SceneCreateRequest } from '@/schemas/sceneSchema.ts';

export async function useCreateScene(request: SceneCreateRequest): Promise<Scene> {
  try {
    const response = await api.post('api/scene', request);
    return SceneSchema.parse(response.data);
  } catch (error) {
    toast.error('Impossible de créer la scène', {
      description: 'Vérifiez les champs puis réessayez.',
    });
    throw error;
  }
}
