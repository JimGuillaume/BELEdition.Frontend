import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { RolePermissionsListSchema, type RolePermissions } from '@/schemas/userSchema.ts';

export async function useGetRolePermissions(): Promise<RolePermissions[]> {
  try {
    const response = await api.get('api/roles/permissions');
    return RolePermissionsListSchema.parse(response.data);
  } catch (error) {
    toast.error('Impossible de charger les rôles', { description: 'Veuillez réessayer plus tard.' });
    throw error;
  }
}
