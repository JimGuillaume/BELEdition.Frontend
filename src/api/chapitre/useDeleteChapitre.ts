import { toast } from 'vue-sonner';
import api from '@/services/api.ts';

export async function useDeleteChapitre(id: string): Promise<void> {
  try {
    await api.delete(`api/chapitre/${id}`);
  } catch (error) {
    toast.error('Impossible de supprimer le chapitre', {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
