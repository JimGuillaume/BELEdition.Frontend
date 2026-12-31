import 'vue-router'

import type { Permission } from '@/lib/permissions'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    requiresAuth?: boolean
    guestOnly?: boolean
    // Route réservée aux utilisateurs ayant cette permission, ou l'une d'elles (sinon retour à l'accueil).
    permission?: Permission | Permission[]
  }
}

export { }
