import { z } from 'zod';

// Statuts d'avancement (table Statut, cahier des charges F-MET-02) :
// Créé (C), En écriture (W), En relecture (R), Terminé (F).
export const STATUT_CODES = ['C', 'W', 'R', 'F'] as const;

export const StatutCodeSchema = z.enum(STATUT_CODES);
export type StatutCode = z.infer<typeof StatutCodeSchema>;

// Statut d'une nouvelle œuvre / d'un nouveau chapitre (F-OEU-02).
export const STATUT_PAR_DEFAUT: StatutCode = 'C';

export const STATUTS: Record<StatutCode, { libelle: string; classe: string }> = {
  C: {
    libelle: 'Créé',
    classe: 'bg-slate-100 text-slate-700 ring-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-600',
  },
  W: {
    libelle: 'En écriture',
    classe: 'bg-sky-100 text-sky-800 ring-sky-300 dark:bg-sky-950 dark:text-sky-200 dark:ring-sky-700',
  },
  R: {
    libelle: 'En relecture',
    classe: 'bg-amber-100 text-amber-800 ring-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:ring-amber-700',
  },
  F: {
    libelle: 'Terminé',
    classe: 'bg-emerald-100 text-emerald-800 ring-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-700',
  },
};
