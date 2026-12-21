import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { AdminUserListSchema, type AdminUser } from '@/schemas/userSchema.ts';

// includeDeleted = true : tous, y compris les comptes supprimés (GET /api/users/all).
export async function useGetUsers(includeDeleted = false): Promise<AdminUser[]> {
  try {
    const response = await api.get(includeDeleted ? 'api/users/all' : 'api/users');
    return AdminUserListSchema.parse(response.data);
  } catch (error) {
    toast.error('Impossible de charger les utilisateurs', {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
