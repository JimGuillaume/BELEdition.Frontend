import type { LocationQueryValue } from 'vue-router';

// Cible du paramètre ?redirect= après connexion : uniquement un chemin interne.
// router.push ne peut pas quitter l'origine (history.pushState), mais on refuse quand même
// « //site » et « /\site », que le navigateur interpréterait comme une autre origine.
export function safeRedirect(value: LocationQueryValue | LocationQueryValue[] | undefined): string {
  return typeof value === 'string' && /^\/(?![/\\])/.test(value) ? value : '/';
}
