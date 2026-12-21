import { toast } from 'vue-sonner';
import api from '@/services/api.ts';

export async function useDeleteUser(id: string): Promise<void> {
  try {
    await api.delete(`api/users/${id}`);
  } catch (error) {
    toast.error('Impossible de supprimer le compte', {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
