import type { Oeuvre } from '@/schemas/oeuvreSchema';

// Exemple : « Modifiée le 24 décembre 2026 ».
export function formatDateOeuvre(o: Pick<Oeuvre, 'dateCreation' | 'dateModification'>): string {
  const date = new Date(o.dateModification ?? o.dateCreation).toLocaleDateString('fr-BE', {
    dateStyle: 'long',
  });
  return `${o.dateModification ? 'Modifiée' : 'Créée'} le ${date}`;
}
