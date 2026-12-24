import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { ChapitreSchema, type Chapitre } from '@/schemas/chapitreSchema.ts';

export async function useGetChapitreById(id: string): Promise<Chapitre> {
  try {
    const response = await api.get(`api/chapitre/${id}`);
    return ChapitreSchema.parse(response.data);
  } catch (error) {
    toast.error('Impossible de charger le chapitre', {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
