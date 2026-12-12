<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppMenubar from '@/components/layout/AppMenubar.vue'
</script>

<template>
  <!-- Même barre que AppLayout, sans barre latérale : pour connexion / inscription -->
  <div class="flex min-h-svh flex-col [--header-height:3.5rem]">
    <AppMenubar guest />
    <RouterView />
  </div>
</template>
