import { z } from 'zod';

// Mêmes valeurs que TypesCorbeille côté backend.
export const TypeCorbeilleSchema = z.enum(['OEUVRE', 'CHAPITRE', 'SCENE', 'UNIVERS', 'FICHE']);

export type TypeCorbeille = z.infer<typeof TypeCorbeilleSchema>;

// Réponse du backend (ElementCorbeilleDto).
export const ElementCorbeilleSchema = z.object({
  type: TypeCorbeilleSchema,
  id: z.string(),
  titre: z.string(),
  idAuteur: z.string().nullable(),
  // Null = compte introuvable.
  auteur: z.string().nullable(),
  dateSuppression: z.iso.datetime({ local: true }),
  // Œuvre ou chapitre parent encore dans la corbeille : à restaurer d'abord.
  parentSupprime: z.string().nullable(),
  // Restaurés avec l'élément.
  nbChapitres: z.number().int(),
  nbScenes: z.number().int(),
  nbFiches: z.number().int(),
});

export type ElementCorbeille = z.infer<typeof ElementCorbeilleSchema>;
