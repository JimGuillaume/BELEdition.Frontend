import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { SceneSchema, type Scene, type SceneCreateRequest } from '@/schemas/sceneSchema.ts';

export async function useCreateScene(request: SceneCreateRequest): Promise<Scene> {
  try {
    const response = await api.post('api/scene', request);
    return SceneSchema.parse(response.data);
  } catch (error) {
    toast.error('Impossible de créer la scène', {
      // Même id que la modification : les échecs de l'enregistrement automatique ne s'empilent pas.
      id: 'scene-enregistrement',
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
