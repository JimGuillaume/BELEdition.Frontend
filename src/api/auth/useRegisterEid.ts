import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { TokenResponseSchema, type RegisterEidRequest } from '@/schemas/authSchema.ts';
import { isUnexpectedError } from '@/lib/problemDetails.ts';

// Renvoie le JWT : l'utilisateur est connecté dès l'inscription.
// Les erreurs 400/404/409 sont relancées sans toast : la page affiche le message.
export async function useRegisterEid(request: RegisterEidRequest): Promise<string> {
  try {
    const response = await api.post('api/auth/eid/register', request);
    return TokenResponseSchema.parse(response.data).token;
  } catch (error) {
    if (isUnexpectedError(error)) {
      toast.error('Impossible de créer le compte', {
        description: 'Le serveur ne répond pas. Veuillez réessayer plus tard.',
      });
    }
    throw error;
  }
}
