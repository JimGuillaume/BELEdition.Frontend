import { z } from 'zod';
import { TypeFicheSchema } from '@/schemas/encyclopedieSchema';

// Réponse du backend (ResultatRechercheDto).
export const ResultatRechercheSchema = z.object({
  type: z.enum(['OEUVRE', 'CHAPITRE', 'UNIVERS', ...TypeFicheSchema.options]),
  id: z.ulid(),
  titre: z.string(),
  // Texte secondaire : résumé, description succincte, ou titre de l'œuvre pour un chapitre.
  detail: z.string().nullable(),
  // Renseigné uniquement pour un chapitre.
  idOeuvre: z.ulid().nullable(),
});

export type ResultatRecherche = z.infer<typeof ResultatRechercheSchema>;
export type TypeResultat = ResultatRecherche['type'];
