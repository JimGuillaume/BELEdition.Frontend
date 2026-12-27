<script setup lang="ts">
import EspaceEcriture from '@/Pages/ecriture/EspaceEcriture.vue';

// id = œuvre.
defineProps<{ id: string; chapitreId: string; sceneId?: string }>();
</script>

<template>
  <EspaceEcriture :chapitre="{ id: chapitreId, oeuvreId: id }" :scene-id="sceneId" />
</template>
