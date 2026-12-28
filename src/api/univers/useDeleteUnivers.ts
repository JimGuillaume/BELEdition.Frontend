import { toast } from 'vue-sonner';
import api from '@/services/api.ts';

// supprimerFiches : supprime aussi ses fiches, sauf celles présentes dans un autre univers.
export async function useDeleteUnivers(id: string, supprimerFiches: boolean): Promise<void> {
  try {
    await api.delete(`api/univers/${id}`, { params: { supprimerFiches } });
  } catch (error) {
    toast.error("Impossible de supprimer l'univers", {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
