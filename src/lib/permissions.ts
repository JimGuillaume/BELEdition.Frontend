// des claims « permission » du JWT, renvoyées par GET /api/auth/me.
export const Permissions = {
  UtilisateurGerer: 'UTILISATEUR_GERER',
  RoleGerer: 'ROLE_GERER',
  PaiementConsulter: 'PAIEMENT_CONSULTER',
  CorbeilleRestaurer: 'CORBEILLE_RESTAURER',
  OeuvreGerer: 'OEUVRE_GERER',
  OeuvreLireToutes: 'OEUVRE_LIRE_TOUTES',
  RemarqueCreer: 'REMARQUE_CREER',
  SceneGererToutes: 'SCENE_GERER_TOUTES',
  StatistiquesConsulter: 'STATISTIQUES_CONSULTER',
} as const;

// 'UTILISATEUR_GERER' | 'ROLE_GERER' | …
export type Permission = (typeof Permissions)[keyof typeof Permissions];

export const ALL_PERMISSIONS = Object.values(Permissions) as Permission[];

// Rôles (table Roles, Application/Common/Security/Roles.cs) : utiles pour la fiche utilisateur.
export const Roles = {
  Administrateur: 'Administrateur',
  PersonnelEdition: "Personnel d'édition",
  Auteur: 'Auteur',
} as const;

export type Role = (typeof Roles)[keyof typeof Roles];
