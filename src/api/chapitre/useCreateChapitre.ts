import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import {
  ChapitreSchema,
  type Chapitre,
  type ChapitreCreateRequest,
} from '@/schemas/chapitreSchema.ts';

export async function useCreateChapitre(request: ChapitreCreateRequest): Promise<Chapitre> {
  try {
    const response = await api.post('api/chapitre', request);
    return ChapitreSchema.parse(response.data);
  } catch (error) {
    toast.error('Impossible de créer le chapitre', {
      description: 'Vérifiez les champs puis réessayez.',
    });
    throw error;
  }
}
