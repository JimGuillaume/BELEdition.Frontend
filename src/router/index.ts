import { createRouter, createWebHistory } from 'vue-router'
import AppLayout from '@/components/layout/AppLayout.vue'
import GuestLayout from '@/components/layout/GuestLayout.vue'
import AccueilPage from '@/Pages/Accueil/AccueilPage.vue'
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
        {
          path: 'connexion/eid',
          name: 'connexion-eid',
          component: () => import('@/Pages/auth/EidCallbackPage.vue'),
          meta: { title: 'Connexion e-ID' },
        },
        {
          // Carte valide sans compte : le backend redirige ici avec un code (?code=…).
          path: 'inscription/eid',
          name: 'inscription-eid',
          component: () => import('@/Pages/auth/EidRegisterPage.vue'),
          meta: { title: 'Inscription e-ID', guestOnly: true },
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
          component: AccueilPage,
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
          path: 'encyclopedie',
          name: 'encyclopedie',
          component: () => import('@/Pages/encyclopedie/EncyclopediePage.vue'),
          meta: { title: 'Encyclopédie' },
        },
        {
          path: 'univers/nouveau',
          name: 'univers-nouveau',
          component: () => import('@/Pages/univers/UniversCreatePage.vue'),
          meta: { title: 'Nouvel univers', permission: Permissions.OeuvreGerer },
        },
        {
          path: 'univers/:id',
          name: 'univers-detail',
          component: () => import('@/Pages/univers/UniversDetailPage.vue'),
          props: true,
          meta: { title: 'Univers' },
        },
        {
          path: 'univers/:id/modifier',
          name: 'univers-modifier',
          component: () => import('@/Pages/univers/UniversEditPage.vue'),
          props: true,
          meta: { title: "Modifier l'univers", permission: Permissions.OeuvreGerer },
        },
        {
          path: 'fiches/nouvelle',
          name: 'fiche-nouvelle',
          component: () => import('@/Pages/fiche/FicheCreatePage.vue'),
          meta: { title: 'Nouvelle fiche', permission: Permissions.OeuvreGerer },
        },
        {
          path: 'fiches/:id',
          name: 'fiche-detail',
          component: () => import('@/Pages/fiche/FicheDetailPage.vue'),
          props: true,
          meta: { title: 'Fiche' },
        },
        {
          path: 'fiches/:id/modifier',
          name: 'fiche-modifier',
          component: () => import('@/Pages/fiche/FicheEditPage.vue'),
          props: true,
          meta: { title: 'Modifier la fiche', permission: Permissions.OeuvreGerer },
        },
        {
          path: 'admin', name: 'admin-tableau-de-bord',
          component: () => import('@/Pages/admin/tableau-de-bord/AdminDashboardPage.vue'),
          meta: { title: 'Tableau de bord', permission: Permissions.StatistiquesConsulter }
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
        {
          // Le personnel d'édition n'y voit que les scènes (F-SCE-07).
          path: 'admin/corbeille', name: 'admin-corbeille',
          component: () => import('@/Pages/admin/corbeille/CorbeillePage.vue'),
          meta: {
            title: 'Corbeille',
            permission: [Permissions.CorbeilleRestaurer, Permissions.SceneGererToutes],
          }
        },
      ],
    },
  ],
})

router.beforeEach(async (to) => {
  const { isAuthenticated, loadMe, hasAnyPermission } = useAuth()

  if (!isAuthenticated.value) await loadMe()

  if (to.meta.requiresAuth && !isAuthenticated.value) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (to.meta.guestOnly && isAuthenticated.value) return { name: 'accueil' }

  if (to.meta.permission && !hasAnyPermission(...[to.meta.permission].flat())) {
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
