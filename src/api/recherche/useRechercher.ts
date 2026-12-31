import api from '@/services/api.ts';
import { ResultatRechercheSchema, type ResultatRecherche } from '@/schemas/rechercheSchema.ts';

// Pas de toast : appelé pendant la saisie, l'erreur est affichée dans la fenêtre de recherche.
// Le backend limite le nombre de résultats par type, titres d'abord.
export async function useRechercher(
  terme: string,
  signal: AbortSignal,
): Promise<ResultatRecherche[]> {
  const response = await api.get('api/recherche', { params: { terme }, signal });
  return ResultatRechercheSchema.array().parse(response.data);
}
