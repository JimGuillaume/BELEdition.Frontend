<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <RouterLink to="/"
              class="flex shrink-0 items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              aria-label="Bel Edition — accueil">
    <svg viewBox="100 66 310 368" class="h-9 w-auto" aria-hidden="true">
      <!-- Livre : brun en clair, crème en sombre -->
      <path class="fill-[#3A2418] dark:fill-[#F5F0E8]"
            d="M250 324 C214 302 168 298 116 308 V408 C168 398 214 402 250 424 Z M262 324 C298 302 344 298 396 308 V408 C344 398 298 402 262 424 Z" />
      <!-- Plume -->
      <path class="fill-[#CC5F0A]"
            d="M392 80 C318 86 270 144 262 224 L258 294 L282 238 C300 230 314 220 326 208 L312 200 C330 194 346 182 358 166 L342 162 C372 142 388 114 392 80 Z" />
      <!-- Tige : même couleur que le fond, suit le thème -->
      <path class="stroke-background" fill="none" stroke-width="8" stroke-linecap="round"
            d="M384 90 C340 134 296 190 272 244" />
      <!-- Trait d'encre qui devient le bord de la page -->
      <path class="stroke-[#CC5F0A]" fill="none" stroke-width="14" stroke-linecap="round"
            d="M258 298 C256 312 254 318 250 320 C214 298 168 294 116 304" />
    </svg>
  </RouterLink>
</template>
