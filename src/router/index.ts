import { createRouter, createWebHistory } from 'vue-router'
import AppLayout from '@/components/layout/AppLayout.vue'
import AccueilPage from '@/Pages/Accueil/AccueilPage.vue'
import { useAuth } from '@/composables/useAuth'
import { setUnauthorizedHandler } from '@/services/api'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      // Chaque route enfant est affichée dans la mise en page avec barre de menu + barre latérale.
      // Ajouter les routes hors de ce bloc pour les pages sans elles (ex. : une page de connexion).
      path: '/',
      component: AppLayout,
      children: [
        {
          path: '',
          name: 'accueil',
          component: AccueilPage,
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
          path: 'profil',
          name: 'profil',
          component: () => import('@/Pages/profil/ProfilPage.vue'),
          meta: { title: 'Mon profil', requiresAuth: true },
        },
      ],
    },
    {
      path: '/connexion',
      name: 'login',
      component: () => import('@/Pages/auth/LoginPage.vue'),
      meta: { title: 'Connexion', guestOnly: true },
    },
    {
      path: '/inscription',
      name: 'register',
      component: () => import('@/Pages/auth/RegisterPage.vue'),
      meta: { title: 'Inscription', guestOnly: true },
    },
  ],
})

router.beforeEach(async (to) => {
  const { isAuthenticated, loadMe } = useAuth()
  if (!isAuthenticated.value) await loadMe()

  if (to.meta.requiresAuth && !isAuthenticated.value) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.guestOnly && isAuthenticated.value) return { name: 'accueil' }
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
