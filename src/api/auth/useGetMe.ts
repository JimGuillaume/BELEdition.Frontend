import api from '@/services/api.ts';
import { CurrentUserSchema, type CurrentUser } from '@/schemas/authSchema.ts';

// Pas de toast : appelé en silence par le routeur pour savoir si le token est encore valide.
export async function useGetMe(): Promise<CurrentUser> {
  const response = await api.get('api/auth/me');
  return CurrentUserSchema.parse(response.data);
}
