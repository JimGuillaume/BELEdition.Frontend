import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { ElementCorbeilleSchema, type ElementCorbeille } from '@/schemas/corbeilleSchema.ts';

export async function useGetCorbeille(): Promise<ElementCorbeille[]> {
  try {
    const response = await api.get('api/corbeille');
    return ElementCorbeilleSchema.array().parse(response.data);
  } catch (error) {
    toast.error('Impossible de charger la corbeille', {
      description: 'Veuillez réessayer plus tard.',
    });
    throw error;
  }
}
