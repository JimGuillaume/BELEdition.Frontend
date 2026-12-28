import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { FicheSchema, type Fiche } from '@/schemas/encyclopedieSchema.ts';

export async function useGetMesFiches(): Promise<Fiche[]> {
  try {
    const response = await api.get('api/fiche');
    return FicheSchema.array().parse(response.data);
  } catch (error) {
    // id fixe : univers et fiches sont chargés ensemble, un seul toast suffit.
    toast.error("Impossible de charger l'encyclopédie", {
      id: 'get-encyclopedie-error',
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
