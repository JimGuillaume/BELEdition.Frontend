import { toast } from 'vue-sonner';
import api from '@/services/api.ts';

export async function useDeleteScene(id: string): Promise<void> {
  try {
    await api.delete(`api/scene/${id}`);
  } catch (error) {
    toast.error('Impossible de supprimer la scène', {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
