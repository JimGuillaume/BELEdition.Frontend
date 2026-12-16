import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { RoleListSchema } from '@/schemas/userSchema.ts';

// Liste des rôles existants (cases à cocher de la fiche). Nécessite ROLE_GERER.
export async function useGetRoles(): Promise<string[]> {
  try {
    const response = await api.get('api/roles');
    return RoleListSchema.parse(response.data);
  } catch (error) {
    toast.error('Impossible de charger la liste des rôles', {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
