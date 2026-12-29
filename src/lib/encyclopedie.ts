import type { Component } from 'vue';
import { CalendarDays, MapPin, Package, UserRound } from '@lucide/vue';
import type { TypeFiche } from '@/schemas/encyclopedieSchema';

export type AttributFiche = 'usage' | 'moyenAcces' | 'temporalite' | 'cause' | 'effets';

interface InfosTypeFiche {
  label: string;
  pluriel: string;
  icone: Component;
  // Variable CSS définie dans main.css, pour les thèmes clair et sombre.
  couleur: string;
  // Champs propres à ce type ; le backend refuse ceux des autres types.
  attributs: { champ: AttributFiche; label: string }[];
}

export const TYPES_FICHE: Record<TypeFiche, InfosTypeFiche> = {
  PERSONNAGE: {
    label: 'Personnage',
    pluriel: 'Personnages',
    icone: UserRound,
    couleur: 'var(--personnage)',
    attributs: [],
  },
  OBJET: {
    label: 'Objet',
    pluriel: 'Objets',
    icone: Package,
    couleur: 'var(--objet)',
    attributs: [{ champ: 'usage', label: 'Usage' }],
  },
  LIEU: {
    label: 'Lieu',
    pluriel: 'Lieux',
    icone: MapPin,
    couleur: 'var(--lieu)',
    attributs: [{ champ: 'moyenAcces', label: "Moyen d'y accéder" }],
  },
  EVENEMENT: {
    label: 'Événement',
    pluriel: 'Événements',
    icone: CalendarDays,
    couleur: 'var(--evenement)',
    attributs: [
      { champ: 'temporalite', label: 'Temporalité' },
      { champ: 'cause', label: 'Cause' },
      { champ: 'effets', label: 'Effets' },
    ],
  },
};

export const ORDRE_TYPES = Object.keys(TYPES_FICHE) as TypeFiche[];

// Minuscules sans accents : « evenement » retrouve « Événement ».
export const normaliser = (texte: string) =>
  texte
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

export const formatDateLongue = (date: string) =>
  new Date(date).toLocaleDateString('fr-BE', { dateStyle: 'long' });
