import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import {
  ChapitreSchema,
  type Chapitre,
  type ChapitreUpdateRequest,
} from '@/schemas/chapitreSchema.ts';

export async function useUpdateChapitre(
  id: string,
  request: ChapitreUpdateRequest,
): Promise<Chapitre> {
  try {
    const response = await api.put(`api/chapitre/${id}`, request);
    return ChapitreSchema.parse(response.data);
  } catch (error) {
    toast.error("Impossible d'enregistrer le chapitre", {
      description: 'Vérifiez les champs puis réessayez.',
    });
    throw error;
  }
}
