import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import {
  UniversDetailSchema,
  type UniversDetail,
  type UniversRequest,
} from '@/schemas/encyclopedieSchema.ts';

export async function useCreateUnivers(request: UniversRequest): Promise<UniversDetail> {
  try {
    const response = await api.post('api/univers', request);
    return UniversDetailSchema.parse(response.data);
  } catch (error) {
    toast.error("Impossible de créer l'univers", {
      description: 'Vérifiez les champs puis réessayez.',
    });
    throw error;
  }
}
