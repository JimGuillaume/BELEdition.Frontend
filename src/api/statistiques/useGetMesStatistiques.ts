import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { StatistiquesSchema, type Statistiques } from '@/schemas/statistiquesSchema.ts';

// Totaux de l'utilisateur connecté.
export async function useGetMesStatistiques(): Promise<Statistiques> {
  try {
    const response = await api.get('api/statistiques');
    return StatistiquesSchema.parse(response.data);
  } catch (error) {
    toast.error('Impossible de charger vos statistiques', {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
