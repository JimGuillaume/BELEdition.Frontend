import { z } from 'zod';

// Réponse du backend (SceneDto).
export const SceneSchema = z.object({
  id: z.ulid(),
  // Null = scène libre, pas encore rattachée à un chapitre.
  idChapitre: z.ulid().nullable(),
  // Entier de 1 à 255 côté backend (byte), contrairement au statut d'un chapitre.
  idStatut: z.number().int(),
  titre: z.string(),
  resume: z.string().nullable(),
  // Texte de la scène (HTML) ; vide = scène pas encore rédigée.
  contenu: z.string(),
  // Position de la scène dans le chapitre.
  ordre: z.number().int(),
  // Calculé par le backend à partir du contenu.
  nbMots: z.number().int(),
  dateCreation: z.iso.datetime({ local: true }),
  dateModification: z.iso.datetime({ local: true }).nullable(),
});

export type Scene = z.infer<typeof SceneSchema>;

// Champ texte facultatif : une chaîne vide est envoyée comme null au backend.
const optionalText = z
  .string()
  .trim()
  .transform((v) => v || null);

// Champs éditables d'une scène, partagés par la création et la modification —
// mêmes règles que Create/UpdateSceneCommandValidator côté backend.
export const SceneFormSchema = z.object({
  titre: z
    .string()
    .trim()
    .min(1, 'Le titre est obligatoire.')
    .max(255, 'Le titre ne doit pas dépasser 255 caractères.'),
  resume: optionalText,
  // Vide autorisé, mais jamais null : le backend le refuse.
  contenu: z.string().trim(),
  // Saisi comme du texte, envoyé comme un entier (int 32 bits côté backend).
  ordre: z
    .string()
    .trim()
    .regex(/^\d+$/, 'La position doit être un nombre entier positif ou nul.')
    .transform(Number)
    .refine((v) => v <= 2147483647, { error: 'La position est trop grande.' }),
});

// Valeurs du formulaire (toutes des chaînes) / données validées (résumé vide -> null).
export type SceneFormValues = z.input<typeof SceneFormSchema>;
export type SceneFormData = z.output<typeof SceneFormSchema>;

// Corps de POST /api/scene
export type SceneCreateRequest = SceneFormData & {
  idChapitre: string | null;
  idStatut: number;
};

// Corps de PUT /api/scene/{id} — changer idChapitre déplace la scène vers un autre chapitre,
// null la détache.
export type SceneUpdateRequest = SceneFormData & {
  idChapitre: string | null;
  idStatut: number;
};

export const emptySceneForm = (ordre: number): SceneFormValues => ({
  titre: '',
  resume: '',
  contenu: '',
  ordre: String(ordre),
});

export const sceneToForm = (s: Scene): SceneFormValues => ({
  titre: s.titre,
  resume: s.resume ?? '',
  contenu: s.contenu,
  ordre: String(s.ordre),
});
