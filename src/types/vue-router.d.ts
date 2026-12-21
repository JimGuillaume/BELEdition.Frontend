import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    // Redirige vers la connexion si personne n'est connecté (hérité par les routes enfants).
    requiresAuth?: boolean
    // Page réservée aux visiteurs (connexion, inscription) : redirige vers l'accueil si connecté.
    guestOnly?: boolean
  }
}

export {}
