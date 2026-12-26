import { computed } from 'vue';
import { useOeuvres } from '@/composables/useOeuvres';

// Teintes de toile de reliure, assez sombres pour le texte crème.
const RELIURES = ['#3A2418', '#8F3F06', '#2F4A3C', '#28405C', '#6B2430', '#4A3A5E'] as const;

// Œuvres voisines dont on évite la couleur : les 2 précédentes, et celles qui se retrouvent
// au-dessus ou au-dessous dans une grille de 5 ou 6 colonnes.
const VOISINES = [1, 2, 5, 6];

// Nombre toujours identique pour un même id (hachage FNV-1a).
function hacher(id: string): number {
  let h = 0x811c9dc5;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  return h >>> 0;
}

// Parmi les couleurs que les voisines n'ont pas, prend une des moins utilisées jusque-là.
function repartirReliures(ids: string[]): Map<string, string> {
  const choisies: string[] = [];
  const usages = new Map<string, number>(RELIURES.map((r) => [r, 0]));
  const couleurs = new Map<string, string>();
  // Un ULID commence par sa date de création : le tri alphabétique suit donc l'ordre de création.
  for (const id of [...ids].sort()) {
    const voisines = VOISINES.map((v) => choisies[choisies.length - v]);
    const libres = RELIURES.filter((r) => !voisines.includes(r));
    const minimum = Math.min(...libres.map((r) => usages.get(r)!));
    const candidates = libres.filter((r) => usages.get(r) === minimum);
    const couleur = candidates[hacher(id) % candidates.length]!;
    choisies.push(couleur);
    usages.set(couleur, minimum + 1);
    couleurs.set(id, couleur);
  }
  return couleurs;
}

// Calculé une seule fois pour toute l'application, à partir de la liste partagée des œuvres.
const { oeuvres } = useOeuvres();
const couleurs = computed(() => repartirReliures(oeuvres.value.map((o) => o.id)));

// Sans id (œuvre en cours de création) : la première teinte.
export function couleurReliure(id?: string): string {
  if (!id) return RELIURES[0];
  return couleurs.value.get(id) ?? RELIURES[hacher(id) % RELIURES.length]!;
}
