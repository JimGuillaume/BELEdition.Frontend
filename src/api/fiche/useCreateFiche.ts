import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import {
  FicheDetailSchema,
  type FicheDetail,
  type FicheCreateRequest,
} from '@/schemas/encyclopedieSchema.ts';

export async function useCreateFiche(request: FicheCreateRequest): Promise<FicheDetail> {
  try {
    const response = await api.post('api/fiche', request);
    return FicheDetailSchema.parse(response.data);
  } catch (error) {
    toast.error('Impossible de créer la fiche', {
      description: 'Vérifiez les champs puis réessayez.',
    });
    throw error;
  }
}
