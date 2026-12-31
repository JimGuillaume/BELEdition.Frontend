import { z } from 'zod';

// --- Réponses du backend ---

// POST /api/auth/login
export const TokenResponseSchema = z.object({
  token: z.string().min(1),
});

// GET /api/auth/me (claims du JWT)
export const CurrentUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  permissions: z.array(z.string()).default([]),
});

export type CurrentUser = z.infer<typeof CurrentUserSchema>;

// POST /api/auth/register -> 201 + UserDto (seuls les champs utiles sont gardés)
export const RegisteredUserSchema = z.object({
  id: z.string(),
  nom: z.string(),
  prenom: z.string(),
  email: z.string(),
});

export type RegisteredUser = z.infer<typeof RegisteredUserSchema>;

// POST /api/auth/eid/identite : nom et prénom lus sur la carte
export const IdentiteEidSchema = z.object({
  nom: z.string(),
  prenom: z.string(),
});

export type IdentiteEid = z.infer<typeof IdentiteEidSchema>;

// --- Formulaires ---

const email = z
  .string()
  .trim()
  .min(1, "L'adresse e-mail est obligatoire.")
  .pipe(z.email('Adresse e-mail invalide.'));

export const LoginFormSchema = z.object({
  email,
  motDePasse: z.string().min(1, 'Le mot de passe est obligatoire.'),
});

export type LoginFormValues = z.input<typeof LoginFormSchema>;
// Corps de POST /api/auth/login
export type LoginRequest = z.output<typeof LoginFormSchema>;

// Mêmes règles que PasswordPolicy côté backend (inscription et changement de mot de passe).
export const motDePasse = z
  .string()
  .min(12, 'Le mot de passe doit contenir au moins 12 caractères.')
  // Classes Unicode pour coller à char.IsUpper / IsLower / IsDigit (accents compris).
  .regex(/\p{Lu}/u, 'Le mot de passe doit contenir une majuscule.')
  .regex(/\p{Ll}/u, 'Le mot de passe doit contenir une minuscule.')
  .regex(/\p{Nd}/u, 'Le mot de passe doit contenir un chiffre.');

export const RegisterFormSchema = z
  .object({
    nom: z.string().trim().min(1, 'Le nom est obligatoire.'),
    prenom: z.string().trim().min(1, 'Le prénom est obligatoire.'),
    email,
    motDePasse,
    // Vérification côté client uniquement : non envoyée au backend.
    confirmation: z.string(),
  })
  .refine((v) => v.motDePasse === v.confirmation, {
    error: 'Les mots de passe ne correspondent pas.',
    path: ['confirmation'],
  });

export type RegisterFormValues = z.input<typeof RegisterFormSchema>;
// Corps de POST /api/auth/register
export type RegisterRequest = Omit<z.output<typeof RegisterFormSchema>, 'confirmation'>;

// Inscription e-ID : le nom et le prénom viennent de la carte, côté serveur.
export const RegisterEidFormSchema = z.object({ email });

// Corps de POST /api/auth/eid/register
export type RegisterEidRequest = z.output<typeof RegisterEidFormSchema> & { code: string };

// Changement de mot de passe (POST /api/auth/change-password)
export const ChangePasswordFormSchema = z
  .object({
    motDePasseActuel: z.string().min(1, 'Le mot de passe actuel est obligatoire.'),
    nouveauMotDePasse: motDePasse,
    // Vérification côté client uniquement : non envoyée au backend.
    confirmation: z.string(),
  })
  .refine((v) => v.nouveauMotDePasse === v.confirmation, {
    error: 'Les mots de passe ne correspondent pas.',
    path: ['confirmation'],
  })
  .refine((v) => v.nouveauMotDePasse !== v.motDePasseActuel, {
    error: "Le nouveau mot de passe doit être différent de l'actuel.",
    path: ['nouveauMotDePasse'],
  });

export type ChangePasswordFormValues = z.input<typeof ChangePasswordFormSchema>;
// Corps de POST /api/auth/change-password
export type ChangePasswordRequest = Omit<z.output<typeof ChangePasswordFormSchema>, 'confirmation'>;

export const emptyChangePasswordForm = (): ChangePasswordFormValues => ({
  motDePasseActuel: '',
  nouveauMotDePasse: '',
  confirmation: '',
});

export const emptyLoginForm = (): LoginFormValues => ({ email: '', motDePasse: '' });

export const emptyRegisterForm = (): RegisterFormValues => ({
  nom: '',
  prenom: '',
  email: '',
  motDePasse: '',
  confirmation: '',
});
