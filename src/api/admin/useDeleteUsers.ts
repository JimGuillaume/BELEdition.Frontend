import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { DeleteUsersResultSchema, type DeleteUsersResult } from '@/schemas/userSchema.ts';
import { getProblemMessage } from '@/lib/problemDetails.ts';

export async function useDeleteUsers(ids: string[]): Promise<DeleteUsersResult> {
  try {
    const response = await api.post('api/users/supprimer', { ids });
    return DeleteUsersResultSchema.parse(response.data);
  } catch (error) {
    toast.error('Impossible de supprimer les comptes', {
      description: getProblemMessage(error) ?? 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
