import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { ChapitreSchema, type Chapitre } from '@/schemas/chapitreSchema.ts';

// Chapitres triés par le backend (ORDER BY Ordre, DateCreation).
export async function useGetChapitresByOeuvreId(oeuvreId: string): Promise<Chapitre[]> {
  try {
    const response = await api.get(`api/chapitre/oeuvre/${oeuvreId}`);
    return ChapitreSchema.array().parse(response.data);
  } catch (error) {
    toast.error('Impossible de charger les chapitres', {
      // Même id : un seul toast quand les chapitres de plusieurs œuvres échouent ensemble.
      id: 'chapitres-chargement',
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
