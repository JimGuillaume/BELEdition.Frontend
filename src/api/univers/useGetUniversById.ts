import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { UniversDetailSchema, type UniversDetail } from '@/schemas/encyclopedieSchema.ts';

export async function useGetUniversById(id: string): Promise<UniversDetail> {
  try {
    const response = await api.get(`api/univers/${id}`);
    return UniversDetailSchema.parse(response.data);
  } catch (error) {
    toast.error("Impossible de charger l'univers", {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
