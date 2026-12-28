import { toast } from 'vue-sonner';
import api from '@/services/api.ts';

export async function useDeleteFiche(id: string): Promise<void> {
  try {
    await api.delete(`api/fiche/${id}`);
  } catch (error) {
    toast.error('Impossible de supprimer la fiche', {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
