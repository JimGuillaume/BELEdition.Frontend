<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <RouterLink to="/"
              class="flex shrink-0 items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              aria-label="Bel Edition — accueil">
    <!-- Glyphe seul, trait épaissi pour garder du poids à côté des icônes du header -->
    <svg viewBox="135 105 250 302" class="h-9 w-auto" aria-hidden="true">
      <g fill="none" stroke-width="34" stroke-linecap="round" stroke-linejoin="round">
        <path class="stroke-[#CC5F0A]" d="M167 136 H327 M197 256 H319 M167 376 H327" />
        <path class="stroke-[#3A2418] dark:stroke-[#CC5F0A]"
              d="M327 136 C351 172 347 228 319 256 C347 284 351 340 327 376" />
      </g>
    </svg>
  </RouterLink>
</template>
