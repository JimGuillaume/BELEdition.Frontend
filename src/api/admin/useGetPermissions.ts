import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { PermissionInfoListSchema, type PermissionInfo } from '@/schemas/userSchema.ts';

export async function useGetPermissions(): Promise<PermissionInfo[]> {
  try {
    const response = await api.get('api/permissions');
    return PermissionInfoListSchema.parse(response.data);
  } catch (error) {
    toast.error('Impossible de charger les permissions', { description: 'Veuillez réessayer plus tard.' });
    throw error;
  }
}
