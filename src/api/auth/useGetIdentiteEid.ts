import api from '@/services/api.ts';
import { IdentiteEidSchema, type IdentiteEid } from '@/schemas/authSchema.ts';

// Erreurs sans toast : la page affiche le message.
export async function useGetIdentiteEid(code: string): Promise<IdentiteEid> {
  const response = await api.post('api/auth/eid/identite', { code });
  return IdentiteEidSchema.parse(response.data);
}
