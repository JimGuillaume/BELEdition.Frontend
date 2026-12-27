import { z } from 'zod';

// Copie locale d'une scène dont l'enregistrement a échoué (hors ligne, session expirée,
// onglet fermé trop tôt). Effacée dès que la scène est enregistrée.
const BrouillonSchema = z.object({
  titre: z.string(),
  contenu: z.string(),
  // Version du serveur sur laquelle le brouillon a été écrit.
  base: z.string(),
});

export type Brouillon = z.infer<typeof BrouillonSchema>;

const key = (sceneId: string) => `beledition_brouillon_${sceneId}`;

export const brouillonScene = {
  get(sceneId: string): Brouillon | null {
    try {
      const raw = localStorage.getItem(key(sceneId));
      return raw ? BrouillonSchema.parse(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  },
  // false si le navigateur refuse l'écriture (stockage bloqué ou plein).
  set(sceneId: string, brouillon: Brouillon): boolean {
    try {
      localStorage.setItem(key(sceneId), JSON.stringify(brouillon));
      return true;
    } catch {
      return false;
    }
  },
  clear(sceneId: string) {
    try {
      localStorage.removeItem(key(sceneId));
    } catch {
      // Ignoré
    }
  },
};
