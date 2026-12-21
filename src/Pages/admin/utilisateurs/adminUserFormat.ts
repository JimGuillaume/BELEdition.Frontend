import type { AdminUser } from '@/schemas/userSchema';

// Le backend renvoie des DateTime UTC sans « Z » (Dapper → Kind Unspecified) :
// sans correction, le navigateur les lirait comme heure locale (1 h de décalage à Bruxelles).
export function parseUtc(iso: string | null): Date | null {
  if (!iso) return null;
  const hasZone = /([zZ]|[+-]\d{2}:\d{2})$/.test(iso);
  const date = new Date(hasZone ? iso : `${iso}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(iso: string | null): string {
  return parseUtc(iso)?.toLocaleDateString('fr-BE', { day: 'numeric', month: 'long', year: 'numeric' }) ?? '';
}

export function formatDateTime(iso: string | null): string {
  return parseUtc(iso)?.toLocaleString('fr-BE', { dateStyle: 'short', timeStyle: 'short' }) ?? '';
}

export function isLocked(u: AdminUser): boolean {
  const until = parseUtc(u.verrouilleJusqua);
  return !!until && until > new Date();
}

// Statut affiché (ordre de priorité : supprimé > suspendu > inactif > verrouillé > actif).
export function userStatus(u: AdminUser): { label: string; class: string } {
  if (u.dateSuppression) return { label: 'Supprimé', class: 'bg-muted text-muted-foreground' };
  if (u.estSuspendu) return { label: 'Suspendu', class: 'bg-destructive/10 text-destructive' };
  if (!u.estActif) return { label: 'Inactif', class: 'bg-muted text-muted-foreground' };
  if (isLocked(u))
    return { label: 'Verrouillé', class: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' };
  return { label: 'Actif', class: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' };
}
