import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { FicheDetailSchema, type FicheDetail } from '@/schemas/encyclopedieSchema.ts';

export async function useGetFicheById(id: string): Promise<FicheDetail> {
  try {
    const response = await api.get(`api/fiche/${id}`);
    return FicheDetailSchema.parse(response.data);
  } catch (error) {
    toast.error('Impossible de charger la fiche', {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
