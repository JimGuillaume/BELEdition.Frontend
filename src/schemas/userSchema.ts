import { z } from 'zod';

// GET/PUT /api/users/{id} -> UserDto (seuls les champs utiles au profil sont gardés)
export const UserSchema = z.object({
  id: z.string(),
  nom: z.string(),
  prenom: z.string(),
  email: z.string(),
  // false = compte itsme uniquement : pas de mot de passe à changer.
  aMotDePasse: z.boolean(),
  dateCreation: z.string(),
});

export type User = z.infer<typeof UserSchema>;

// Mêmes règles que User.SetNom / SetPrenom / SetEmail côté backend.
export const ProfilFormSchema = z.object({
  prenom: z.string().trim().min(1, 'Le prénom est obligatoire.'),
  nom: z.string().trim().min(1, 'Le nom est obligatoire.'),
  email: z
    .string()
    .trim()
    .min(1, "L'adresse e-mail est obligatoire.")
    .pipe(z.email('Adresse e-mail invalide.')),
});

export type ProfilFormValues = z.input<typeof ProfilFormSchema>;
export type ProfilFormData = z.output<typeof ProfilFormSchema>;

// Corps de PUT /api/users/{id}. L'état du compte n'est jamais envoyé depuis le profil :
// null = inchangé côté backend. Le mot de passe se change via POST /api/auth/change-password.
export type UpdateUserRequest = ProfilFormData & {
  estActif: null;
  estSuspendu: null;
};

export const userToForm = (u: User): ProfilFormValues => ({
  prenom: u.prenom,
  nom: u.nom,
  email: u.email,
});
