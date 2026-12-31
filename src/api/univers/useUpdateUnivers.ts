import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import {
  UniversDetailSchema,
  type UniversDetail,
  type UniversRequest,
} from '@/schemas/encyclopedieSchema.ts';

export async function useUpdateUnivers(
  id: string,
  request: UniversRequest,
): Promise<UniversDetail> {
  try {
    const response = await api.put(`api/univers/${id}`, request);
    return UniversDetailSchema.parse(response.data);
  } catch (error) {
    toast.error("Impossible d'enregistrer l'univers", {
      description: 'Vérifiez les champs puis réessayez.',
    });
    throw error;
  }
}
