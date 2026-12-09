import { z } from 'zod';

// Réponse du backend (ChapitreDto).
export const ChapitreSchema = z.object({
  id: z.ulid(),
  // Null = chapitre pas encore rattaché à une œuvre.
  idOeuvre: z.ulid().nullable(),
  idAuteur: z.string().length(26),
  idStatut: z.string().length(26),
  titre: z.string(),
  resume: z.string().nullable(),
  // Texte du chapitre (HTML assaini côté backend).
  contenu: z.string().nullable(),
  // Position du chapitre dans l'œuvre.
  ordre: z.number().int(),
  dateCreation: z.iso.datetime({ local: true }),
  dateModification: z.iso.datetime({ local: true }).nullable(),
});

export type Chapitre = z.infer<typeof ChapitreSchema>;

// Champ texte facultatif : une chaîne vide est envoyée comme null au backend.
const optionalText = z
  .string()
  .trim()
  .transform((v) => v || null);

// Champs éditables d'un chapitre, partagés par la création et la modification —
// mêmes règles que Create/UpdateChapitreCommandValidator côté backend.
export const ChapitreFormSchema = z.object({
  titre: z
    .string()
    .trim()
    .min(1, 'Le titre est obligatoire.')
    .max(255, 'Le titre ne doit pas dépasser 255 caractères.'),
  resume: optionalText,
  contenu: optionalText,
});

// Valeurs du formulaire (toutes des chaînes) / données validées (chaînes vides -> null).
export type ChapitreFormValues = z.input<typeof ChapitreFormSchema>;
export type ChapitreFormData = z.output<typeof ChapitreFormSchema>;

// Corps de PUT /api/chapitre/{id}
export type ChapitreUpdateRequest = ChapitreFormData & {
  idStatut: string;
  ordre: number;
};

// Corps de POST /api/chapitre
export type ChapitreCreateRequest = ChapitreFormData & {
  idOeuvre: string | null;
  idAuteur: string;
  idStatut: string;
  ordre: number;
};

export const emptyChapitreForm = (): ChapitreFormValues => ({
  titre: '',
  resume: '',
  contenu: '',
});

export const chapitreToForm = (c: Chapitre): ChapitreFormValues => ({
  titre: c.titre,
  resume: c.resume ?? '',
  contenu: c.contenu ?? '',
});
