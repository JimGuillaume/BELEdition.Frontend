import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { AdminUserSchema, type AdminUser } from '@/schemas/userSchema.ts';

// Même endpoint que le profil (GET /api/users/{id}), mais on garde l'état du compte.
export async function useGetAdminUser(id: string): Promise<AdminUser> {
  try {
    const response = await api.get(`api/users/${id}`);
    return AdminUserSchema.parse(response.data);
  } catch (error) {
    toast.error("Impossible de charger la fiche de l'utilisateur", {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
