import { toast } from 'vue-sonner';
import api from '@/services/api.ts';
import { UniversSchema, type Univers } from '@/schemas/encyclopedieSchema.ts';

export async function useGetMesUnivers(): Promise<Univers[]> {
    try {
        const response = await api.get('api/univers');
        return UniversSchema.array().parse(response.data);
    } catch (error) {
        // id fixe : univers et fiches sont chargés ensemble, un seul toast suffit.
        toast.error("Impossible de charger l'encyclopédie", {
            id: 'get-encyclopedie-error',
            description: 'Veuillez réessayer plus tard.',
        });
        throw error;
    }
}
