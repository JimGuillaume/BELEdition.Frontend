import { createGlobalState, useDark, useToggle } from '@vueuse/core';

/**
 * Thème clair / sombre partagé par toute l'application.
 * Ajoute la classe `dark` sur <html> et persiste le choix dans le localStorage
 * (clé `vueuse-color-scheme`). Par défaut, suit la préférence du système.
 */
export const useTheme = createGlobalState(() => {
  const isDark = useDark();
  const toggleDark = useToggle(isDark);

  return { isDark, toggleDark };
});
