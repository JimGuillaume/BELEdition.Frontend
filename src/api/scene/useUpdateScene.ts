import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { SceneSchema, type Scene, type SceneUpdateRequest } from '@/schemas/sceneSchema.ts';

export async function useUpdateScene(id: string, request: SceneUpdateRequest): Promise<Scene> {
  try {
    const response = await api.put(`api/scene/${id}`, request);
    return SceneSchema.parse(response.data);
  } catch (error) {
    toast.error("Impossible d'enregistrer la scène", {
      // Même id : les échecs répétés de l'enregistrement automatique ne s'empilent pas.
      id: 'scene-enregistrement',
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
