import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { TokenResponseSchema, type LoginRequest } from '@/schemas/authSchema.ts';
import { isUnexpectedError } from '@/lib/problemDetails.ts';

// Renvoie le JWT. Les erreurs 401/403/423 sont relancées sans toast : la page affiche le message.
export async function useLogin(request: LoginRequest): Promise<string> {
  try {
    const response = await api.post('api/auth/login', request);
    return TokenResponseSchema.parse(response.data).token;
  } catch (error) {
    if (isUnexpectedError(error)) {
      toast.error('Impossible de se connecter', {
        description: 'Le serveur ne répond pas. Veuillez réessayer plus tard.',
      });
    }
    throw error;
  }
}
