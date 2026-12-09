import { isAxiosError } from 'axios';

// Erreurs renvoyées par le backend au format ProblemDetails :
// Problem(detail) -> { title, detail } ; ValidationProblem -> { title, errors: { Champ: [messages] } }.
type ProblemDetails = {
  title?: string;
  detail?: string;
  errors?: Record<string, string[]>;
};

export function getProblem(error: unknown): ProblemDetails | null {
  if (!isAxiosError(error) || !error.response) return null;
  const data: unknown = error.response.data;
  return data && typeof data === 'object' ? (data as ProblemDetails) : null;
}

// Message à afficher pour une erreur 4xx, ou null s'il n'y en a pas.
export function getProblemMessage(error: unknown): string | null {
  const problem = getProblem(error);
  return problem?.detail ?? problem?.title ?? null;
}

// Erreur réseau, 5xx ou réponse illisible : à signaler par un toast plutôt que dans le formulaire.
export function isUnexpectedError(error: unknown): boolean {
  if (!isAxiosError(error) || !error.response) return true;
  return error.response.status >= 500;
}

// Les erreurs FluentValidation arrivent avec les noms C# (« MotDePasse ») : on les ramène au camelCase.
export function getFieldErrors(error: unknown): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const [key, messages] of Object.entries(getProblem(error)?.errors ?? {})) {
    const field = key.charAt(0).toLowerCase() + key.slice(1);
    if (messages[0]) fieldErrors[field] = messages[0];
  }
  return fieldErrors;
}
