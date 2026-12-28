import { z } from 'zod';

// Univers et fiches dans un seul fichier : chaque détail contient la liste de l'autre,
// deux fichiers s'importeraient mutuellement.

// Valeurs de TypesFiche côté backend.
export const TypeFicheSchema = z.enum(['PERSONNAGE', 'OBJET', 'LIEU', 'EVENEMENT']);
export type TypeFiche = z.infer<typeof TypeFicheSchema>;

// Éléments de liste (UniversDto / FicheDto).
export const UniversSchema = z.object({
  id: z.ulid(),
  nom: z.string(),
  descriptionSuccincte: z.string().nullable(),
});

export const FicheSchema = z.object({
  id: z.ulid(),
  typeFiche: TypeFicheSchema,
  nom: z.string(),
  descriptionSuccincte: z.string().nullable(),
});

const detailCommun = {
  idAuteur: z.string().length(26),
  descriptionDetaillee: z.string().nullable(),
  dateCreation: z.iso.datetime({ local: true }),
  dateModification: z.iso.datetime({ local: true }).nullable(),
};

// UniversDetailDto / FicheDetailDto.
export const UniversDetailSchema = UniversSchema.extend({
  ...detailCommun,
  fiches: FicheSchema.array(),
});

export const FicheDetailSchema = FicheSchema.extend({
  ...detailCommun,
  usage: z.string().nullable(),
  moyenAcces: z.string().nullable(),
  temporalite: z.string().nullable(),
  cause: z.string().nullable(),
  effets: z.string().nullable(),
  univers: UniversSchema.array(),
});

export type Univers = z.infer<typeof UniversSchema>;
export type Fiche = z.infer<typeof FicheSchema>;
export type UniversDetail = z.infer<typeof UniversDetailSchema>;
export type FicheDetail = z.infer<typeof FicheDetailSchema>;

// Champs des formulaires — mêmes règles que les validateurs du backend.
const nom = z
  .string()
  .trim()
  .min(1, 'Le nom est obligatoire.')
  .max(255, 'Le nom ne doit pas dépasser 255 caractères.');

// Champ texte facultatif : une chaîne vide est envoyée comme null au backend.
const texte = z
  .string()
  .trim()
  .transform((v) => v || null);

const texteLimite = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Ce champ ne doit pas dépasser ${max} caractères.`)
    .transform((v) => v || null);

export const UniversFormSchema = z.object({
  nom,
  descriptionSuccincte: texteLimite(500),
  descriptionDetaillee: texte,
  // Liste complète des fiches cochées : une fiche absente est déliée.
  idsFiches: z.array(z.string()),
});

export const FicheFormSchema = z.object({
  nom,
  descriptionSuccincte: texteLimite(500),
  descriptionDetaillee: texte,
  usage: texteLimite(1000),
  moyenAcces: texteLimite(1000),
  temporalite: texteLimite(1000),
  cause: texteLimite(1000),
  effets: texteLimite(1000),
  // Liste complète des univers cochés : un univers absent est délié.
  idsUnivers: z.array(z.string()),
});

export type UniversFormValues = z.input<typeof UniversFormSchema>;
export type FicheFormValues = z.input<typeof FicheFormSchema>;

// Corps de POST et PUT /api/univers
export type UniversRequest = z.output<typeof UniversFormSchema>;
// Corps de PUT /api/fiche/{id} : le type n'est pas modifiable
export type FicheUpdateRequest = z.output<typeof FicheFormSchema>;
// Corps de POST /api/fiche
export type FicheCreateRequest = FicheUpdateRequest & { typeFiche: TypeFiche };

export const emptyUniversForm = (): UniversFormValues => ({
  nom: '',
  descriptionSuccincte: '',
  descriptionDetaillee: '',
  idsFiches: [],
});

export const universToForm = (u: UniversDetail): UniversFormValues => ({
  nom: u.nom,
  descriptionSuccincte: u.descriptionSuccincte ?? '',
  descriptionDetaillee: u.descriptionDetaillee ?? '',
  idsFiches: u.fiches.map((f) => f.id),
});

export const emptyFicheForm = (idsUnivers: string[] = []): FicheFormValues => ({
  nom: '',
  descriptionSuccincte: '',
  descriptionDetaillee: '',
  usage: '',
  moyenAcces: '',
  temporalite: '',
  cause: '',
  effets: '',
  idsUnivers,
});

export const ficheToForm = (f: FicheDetail): FicheFormValues => ({
  nom: f.nom,
  descriptionSuccincte: f.descriptionSuccincte ?? '',
  descriptionDetaillee: f.descriptionDetaillee ?? '',
  usage: f.usage ?? '',
  moyenAcces: f.moyenAcces ?? '',
  temporalite: f.temporalite ?? '',
  cause: f.cause ?? '',
  effets: f.effets ?? '',
  idsUnivers: f.univers.map((u) => u.id),
});
