<script setup lang="ts">
import EspaceEcriture from '@/Pages/ecriture/EspaceEcriture.vue';

// Accueil connecté : une page blanche, sans lien avec un chapitre ou une œuvre.
defineProps<{ sceneId?: string }>();
</script>

<template>
  <EspaceEcriture :scene-id="sceneId" />
</template>
