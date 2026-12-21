import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { UserSchema, type User } from '@/schemas/userSchema.ts';

export async function useGetUserById(id: string): Promise<User> {
  try {
    const response = await api.get(`api/users/${id}`);
    return UserSchema.parse(response.data);
  } catch (error) {
    toast.error('Impossible de charger le profil', {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
