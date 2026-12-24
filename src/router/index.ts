import { createRouter, createWebHistory } from 'vue-router'
import AppLayout from '@/components/layout/AppLayout.vue'
import GuestLayout from '@/components/layout/GuestLayout.vue'
import GuestHomePage from '@/Pages/Accueil/GuestHomePage.vue'
import { useAuth } from '@/composables/useAuth'
import { setUnauthorizedHandler } from '@/services/api'
import { Permissions } from '@/lib/permissions'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      // Espace invité : barre réduite (logo + connexion/inscription), sans barre latérale.
      // « / » serait capturé par AppLayout (sans enfant '') au lieu de la page d'accueil invité.
      path: '/',
      component: GuestLayout,
      children: [
        {
          path: '',
          name: 'bienvenue',
          component: GuestHomePage,
          meta: { title: 'Bienvenue', guestOnly: true },
        },
        {
          path: 'connexion',
          name: 'login',
          component: () => import('@/Pages/auth/LoginPage.vue'),
          meta: { title: 'Connexion', guestOnly: true },
        },
        {
          path: 'inscription',
          name: 'register',
          component: () => import('@/Pages/auth/RegisterPage.vue'),
          meta: { title: 'Inscription', guestOnly: true },
        },
      ],
    },
    {
      // Espace connecté : barre de menu complète + barre latérale.
      // requiresAuth s'applique à toutes les routes enfants (to.meta fusionne les meta des parents).
      path: '/',
      component: AppLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: 'accueil/:sceneId?',
          name: 'accueil',
          component: () => import('@/Pages/Accueil/AccueilPage.vue'),
          props: true,
          meta: { title: 'Accueil' },
        },
        {
          path: 'oeuvres',
          name: 'oeuvres',
          component: () => import('@/Pages/oeuvre/OeuvreOverviewPage.vue'),
          meta: { title: 'Œuvres' },
        },
        {
          path: 'oeuvres/nouvelle',
          name: 'oeuvre-nouvelle',
          component: () => import('@/Pages/oeuvre/OeuvreCreatePage.vue'),
          meta: { title: 'Nouvelle œuvre' },
        },
        {
          path: 'oeuvres/:id',
          name: 'oeuvre-detail',
          component: () => import('@/Pages/oeuvre/OeuvreDetailPage.vue'),
          props: true,
          meta: { title: 'Œuvre' },
        },
        {
          path: 'oeuvres/:id/parametres',
          name: 'oeuvre-parametres',
          component: () => import('@/Pages/oeuvre/OeuvreSettingsPage.vue'),
          props: true,
          meta: { title: "Paramètres de l'œuvre" },
        },
        {
          path: 'oeuvres/:id/chapitres/nouveau',
          name: 'chapitre-nouveau',
          component: () => import('@/Pages/chapitre/ChapitreCreatePage.vue'),
          props: true,
          meta: { title: 'Nouveau chapitre' },
        },
        {
          path: 'oeuvres/:id/chapitres/:chapitreId',
          name: 'chapitre-edition',
          component: () => import('@/Pages/chapitre/ChapitreEditPage.vue'),
          props: true,
          meta: { title: 'Chapitre' },
        },
        {
          path: 'oeuvres/:id/chapitres/:chapitreId/ecriture/:sceneId?',
          name: 'ecriture',
          component: () => import('@/Pages/ecriture/EcriturePage.vue'),
          props: true,
          meta: { title: 'Écriture' },
        },
        {
          path: 'profil',
          name: 'profil',
          component: () => import('@/Pages/profil/ProfilPage.vue'),
          meta: { title: 'Mon profil' },
        },
        {
          path: 'parametres',
          name: 'parametres',
          component: () => import('@/Pages/profil/ParametresPage.vue'),
          meta: { title: 'Paramètres' },
        },
        {
          path: 'admin/utilisateurs', name: 'admin-utilisateurs',
          component: () => import('@/Pages/admin/utilisateurs/AdminUserListPage.vue'),
          meta: { title: 'Utilisateurs', permission: Permissions.UtilisateurGerer }
        },
        {
          path: 'admin/utilisateurs/:id', name: 'admin-utilisateur',
          component: () => import('@/Pages/admin/utilisateurs/AdminUserPage.vue'),
          props: true, meta: { title: 'Fiche utilisateur', permission: Permissions.UtilisateurGerer }
        },
        {
          path: 'admin/roles', name: 'admin-roles',
          component: () => import('@/Pages/admin/roles/AdminRolesPage.vue'),
          meta: { title: 'Rôles et permissions', permission: Permissions.RoleGerer }
        },
      ],
    },
  ],
})

router.beforeEach(async (to) => {
  const { isAuthenticated, loadMe, hasPermission } = useAuth()

  if (!isAuthenticated.value) await loadMe()

  if (to.meta.requiresAuth && !isAuthenticated.value) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (to.meta.guestOnly && isAuthenticated.value) return { name: 'accueil' }

  if (to.meta.permission && !hasPermission(to.meta.permission)) {
    return { name: 'accueil' }
  }
})

// Session expirée pendant l'utilisation (401 sur un appel API) : retour à la connexion.
setUnauthorizedHandler(() => {
  useAuth().logout()
  const current = router.currentRoute.value
  if (current.meta.requiresAuth) {
    router.push({ name: 'login', query: { redirect: current.fullPath } })
  }
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} - Bel Edition` : 'Bel Edition'
})

export default router
