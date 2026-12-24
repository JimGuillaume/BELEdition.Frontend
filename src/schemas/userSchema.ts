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

// --- Back-office (admin) ---

// UserDto complet : l'état du compte est nécessaire pour la fiche et la liste.
export const AdminUserSchema = UserSchema.extend({
  estActif: z.boolean(),
  estSuspendu: z.boolean(),
  tentativesEchouees: z.number(),
  verrouilleJusqua: z.string().nullable(),
  dateSuppression: z.string().nullable(),
  // Rempli par les listes (GET /api/users, /all) ; null sur GET /api/users/{id}.
  role: z.string().nullish(),
});

export type AdminUser = z.infer<typeof AdminUserSchema>;

// GET /api/users et GET /api/users/all
export const AdminUserListSchema = z.array(AdminUserSchema);

// Corps de PUT /api/users/{id} envoyé par un admin : l'état du compte est réellement appliqué.
export type AdminUpdateUserRequest = ProfilFormData & {
  estActif: boolean;
  estSuspendu: boolean;
};

// GET /api/roles, GET/PUT /api/users/{id}/roles -> libellés des rôles
export const RoleListSchema = z.array(z.string());

// POST /api/users/supprimer
export const DeleteUsersResultSchema = z.object({
  supprimes: z.array(z.string()),
  ignores: z.array(z.string()),
});

export type DeleteUsersResult = z.infer<typeof DeleteUsersResultSchema>;

// GET /api/roles/permissions, PUT /api/roles/{id}/permissions
export const RolePermissionsSchema = z.object({
  id: z.number(),
  libelle: z.string(),
  permissions: z.array(z.string()),
});
export const RolePermissionsListSchema = z.array(RolePermissionsSchema);
export type RolePermissions = z.infer<typeof RolePermissionsSchema>;

// GET /api/permissions
export const PermissionInfoSchema = z.object({
  code: z.string(),
  description: z.string().nullable(),
});
export const PermissionInfoListSchema = z.array(PermissionInfoSchema);
export type PermissionInfo = z.infer<typeof PermissionInfoSchema>;
