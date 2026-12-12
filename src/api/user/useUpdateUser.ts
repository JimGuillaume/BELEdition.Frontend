import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import {
  UserSchema,
  type ProfilFormData,
  type UpdateUserRequest,
  type User,
} from '@/schemas/userSchema.ts';
import { isUnexpectedError } from '@/lib/problemDetails.ts';

// Les erreurs 400 sont relancées sans toast : le formulaire les affiche sous les champs.
export async function useUpdateUser(id: string, data: ProfilFormData): Promise<User> {
  try {
    const body: UpdateUserRequest = { ...data, estActif: null, estSuspendu: null };
    const response = await api.put(`api/users/${id}`, body);
    return UserSchema.parse(response.data);
  } catch (error) {
    if (isUnexpectedError(error)) {
      toast.error("Impossible d'enregistrer le profil", {
        description: 'Vérifiez les champs puis réessayez.',
      });
    }
    throw error;
  }
}
