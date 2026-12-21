import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import {
  RegisteredUserSchema,
  type RegisteredUser,
  type RegisterRequest,
} from '@/schemas/authSchema.ts';
import { isUnexpectedError } from '@/lib/problemDetails.ts';

// Le backend renvoie 201 + l'utilisateur, sans token : il faut se connecter ensuite.
// Les erreurs 400/409 sont relancées sans toast : la page affiche le message.
export async function useRegister(request: RegisterRequest): Promise<RegisteredUser> {
  try {
    const response = await api.post('api/auth/register', request);
    return RegisteredUserSchema.parse(response.data);
  } catch (error) {
    if (isUnexpectedError(error)) {
      toast.error('Impossible de créer le compte', {
        description: 'Le serveur ne répond pas. Veuillez réessayer plus tard.',
      });
    }
    throw error;
  }
}
