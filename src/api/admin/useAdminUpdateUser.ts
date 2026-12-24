import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import {
  AdminUserSchema,
  type AdminUpdateUserRequest,
  type AdminUser,
} from '@/schemas/userSchema.ts';
import { isUnexpectedError } from '@/lib/problemDetails.ts';

// a UTILISATEUR_GERER ; suspendre ou désactiver un compte révoque ses tokens.
export async function useAdminUpdateUser(
  id: string,
  body: AdminUpdateUserRequest,
): Promise<AdminUser> {
  try {
    const response = await api.put(`api/users/${id}`, body);
    return AdminUserSchema.parse(response.data);
  } catch (error) {
    if (isUnexpectedError(error)) {
      toast.error("Impossible d'enregistrer l'utilisateur", {
        description: 'Vérifiez les champs puis réessayez.',
      });
    }
    throw error;
  }
}
