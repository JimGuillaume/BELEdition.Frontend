import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { RolePermissionsSchema, type RolePermissions } from '@/schemas/userSchema.ts';
import { getProblemMessage } from '@/lib/problemDetails.ts';

export async function useUpdateRolePermissions(id: number, permissions: string[]): Promise<RolePermissions> {
  try {
    const response = await api.put(`api/roles/${id}/permissions`, { permissions });
    return RolePermissionsSchema.parse(response.data);
  } catch (error) {
    toast.error("Impossible d'enregistrer les permissions", {
      description: getProblemMessage(error) ?? 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
