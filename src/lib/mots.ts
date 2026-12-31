// Même règle que CompteurMots côté backend : la ponctuation isolée ne compte pas.
export const compterMots = (texte: string) =>
  texte.split(/\s+/).filter((mot) => /[\p{L}\p{Nd}]/u.test(mot)).length;

// En français, 0 et 1 sont au singulier.
export const formatMots = (n: number) => `${n.toLocaleString('fr')} ${n < 2 ? 'mot' : 'mots'}`;
