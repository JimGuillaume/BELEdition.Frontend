import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import {
  StatistiquesGlobalesSchema,
  type StatistiquesGlobales,
} from '@/schemas/statistiquesGlobalesSchema.ts';

export async function useGetStatistiquesGlobales(): Promise<StatistiquesGlobales> {
  try {
    const response = await api.get('api/statistiques/admin');
    return StatistiquesGlobalesSchema.parse(response.data);
  } catch (error) {
    toast.error('Impossible de charger le tableau de bord', {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
