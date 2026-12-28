import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import {
  FicheDetailSchema,
  type FicheDetail,
  type FicheUpdateRequest,
} from '@/schemas/encyclopedieSchema.ts';

export async function useUpdateFiche(
  id: string,
  request: FicheUpdateRequest,
): Promise<FicheDetail> {
  try {
    const response = await api.put(`api/fiche/${id}`, request);
    return FicheDetailSchema.parse(response.data);
  } catch (error) {
    toast.error("Impossible d'enregistrer la fiche", {
      description: 'Vérifiez les champs puis réessayez.',
    });
    throw error;
  }
}
