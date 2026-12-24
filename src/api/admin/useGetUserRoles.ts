import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { RoleListSchema } from '@/schemas/userSchema.ts';

export async function useGetUserRoles(id: string): Promise<string[]> {
  try {
    const response = await api.get(`api/users/${id}/roles`);
    return RoleListSchema.parse(response.data);
  } catch (error) {
    toast.error("Impossible de charger les rôles de l'utilisateur", {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
