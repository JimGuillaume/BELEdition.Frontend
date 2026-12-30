import { z } from 'zod';

// Réponse du backend (StatistiquesDto).
export const StatistiquesSchema = z.object({
  nbOeuvres: z.number().int(),
  nbChapitres: z.number().int(),
  nbScenes: z.number().int(),
  // Somme des mots des scènes.
  nbMots: z.number().int(),
});

export type Statistiques = z.infer<typeof StatistiquesSchema>;
