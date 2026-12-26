import api from '@/services/api.ts';
import { TokenResponseSchema } from '@/schemas/authSchema.ts';

export async function useEchangeCode(code: string): Promise<string> {
  const response = await api.post('api/auth/echange', { code });
  return TokenResponseSchema.parse(response.data).token;
}
