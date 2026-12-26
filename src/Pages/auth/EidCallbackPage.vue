<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuth } from '@/composables/useAuth';

const route = useRoute();
const router = useRouter();
const { loginWithCode } = useAuth();
const erreur = ref<string | null>(null);

const messages: Record<string, string> = {
  certificat: "Carte e-ID non reconnue (lecteur, PIN annulé, carte expirée ou révoquée).",
  NonLie: "Aucun compte n'est lié à cette carte e-ID.",
  Suspendu: "L'accès à ce compte est suspendu.",
  Verrouille: 'Compte temporairement verrouillé.',
};

onMounted(async () => {
  const code = route.query.code as string | undefined;
  const e = route.query.erreur as string | undefined;
  if (e) { erreur.value = messages[e] ?? 'Connexion e-ID impossible.'; return; }
  if (!code) { erreur.value = 'Connexion e-ID impossible.'; return; }
  try {
    await loginWithCode(code);
    await router.replace('/accueil');
  } catch {
    erreur.value = 'Le lien de connexion a expiré. Réessayez.';
  }
});
</script>

<template>
  <p v-if="!erreur">Connexion en cours…</p>
  <div v-else>
    <p>{{ erreur }}</p>
    <RouterLink to="/connexion">Retour à la connexion</RouterLink>
  </div>
</template>
