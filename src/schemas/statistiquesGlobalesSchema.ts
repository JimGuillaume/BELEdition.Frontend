import { z } from 'zod';

// Réponse du backend (StatistiquesGlobalesDto) : toute la plateforme.
const ActiviteMoisSchema = z.object({
  annee: z.number().int(),
  // 1 = janvier
  mois: z.number().int(),
  nbInscriptions: z.number().int(),
  nbOeuvres: z.number().int(),
});

export const StatistiquesGlobalesSchema = z.object({
  totaux: z.object({
    nbAuteurs: z.number().int(),
    nbAuteursSuspendus: z.number().int(),
    // Ont écrit une scène dans les 30 derniers jours.
    nbAuteursActifs: z.number().int(),
    nbOeuvres: z.number().int(),
    nbMots: z.number().int(),
  }),
  corbeille: z.object({
    nbOeuvres: z.number().int(),
    nbChapitres: z.number().int(),
    nbScenes: z.number().int(),
    nbUnivers: z.number().int(),
    nbFiches: z.number().int(),
  }),
  // 12 mois, du plus ancien au mois en cours.
  activite: ActiviteMoisSchema.array(),
});

export type StatistiquesGlobales = z.infer<typeof StatistiquesGlobalesSchema>;
export type ActiviteMois = z.infer<typeof ActiviteMoisSchema>;
