import { isAxiosError } from 'axios';
import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { getProblem } from '@/lib/problemDetails';
import type { TypeCorbeille } from '@/schemas/corbeilleSchema.ts';

export async function useRestaurerElement(type: TypeCorbeille, id: string): Promise<void> {
  try {
    await api.post(`api/corbeille/${type}/${id}/restaurer`);
  } catch (error) {
    const statut = isAxiosError(error) ? error.response?.status : undefined;
    toast.error('Impossible de restaurer cet élément', {
      description:
        statut === 404
          ? "Il n'est plus dans la corbeille."
          : // 409 : le parent est encore dans la corbeille.
          (getProblem(error)?.detail ?? 'Veuillez réessayer plus tard.'),
    });
    throw error;
  }
}
