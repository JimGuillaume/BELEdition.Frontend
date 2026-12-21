import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { TokenResponseSchema, type ChangePasswordRequest } from '@/schemas/authSchema.ts';
import { isUnexpectedError } from '@/lib/problemDetails.ts';

// Renvoie le nouveau JWT : les anciens sont révoqués par le backend.
export async function useChangePassword(request: ChangePasswordRequest): Promise<string> {
  try {
    const response = await api.post('api/auth/change-password', request);
    return TokenResponseSchema.parse(response.data).token;
  } catch (error) {
    if (isUnexpectedError(error)) {
      toast.error('Impossible de changer le mot de passe', {
        description: 'Le serveur ne répond pas. Veuillez réessayer plus tard.',
      });
    }
    throw error;
  }
}
