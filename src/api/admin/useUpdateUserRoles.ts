import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { RoleListSchema } from '@/schemas/userSchema.ts';
import { isUnexpectedError } from '@/lib/problemDetails.ts';

// 400 (aucun rôle, rôle inconnu, retrait de son propre rôle Administrateur) :
export async function useUpdateUserRoles(id: string, roles: string[]): Promise<string[]> {
  try {
    const response = await api.put(`api/users/${id}/roles`, { roles });
    return RoleListSchema.parse(response.data);
  } catch (error) {
    if (isUnexpectedError(error)) {
      toast.error("Impossible d'enregistrer les rôles", {
        description: 'Veuillez réessayer plus tard.',
      });
    }
    throw error;
  }
}
