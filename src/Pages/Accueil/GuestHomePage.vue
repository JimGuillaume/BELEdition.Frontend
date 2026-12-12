<script setup lang="ts">
import { BookOpen, ChartNoAxesColumn, Library } from '@lucide/vue'
import { Button } from '@/components/ui/button'

// Page d'accueil publique (visiteur non connecté). L'accueil connecté reste AccueilPage.
const features = [
  {
    icon: BookOpen,
    title: 'Rédigez vos œuvres',
    text: 'Romans, nouvelles et essais, découpés en chapitres et en scènes, dans un éditeur de texte mis en forme.',
  },
  {
    icon: Library,
    title: 'Construisez votre encyclopédie',
    text: 'Personnages, objets, lieux et événements, regroupés en univers et consultables sans quitter l’éditeur.',
  },
  {
    icon: ChartNoAxesColumn,
    title: 'Suivez votre avancement',
    text: 'Nombre de mots, statut de chaque élément et export PDF de votre œuvre.',
  },
]
</script>

<template>
  <main class="bg-muted/30 flex flex-1 flex-col items-center justify-center gap-12 px-4 py-16">
    <section class="flex max-w-2xl flex-col items-center gap-6 text-center">
      <h1 class="text-4xl font-semibold tracking-tight sm:text-5xl">Bel Edition</h1>
      <p class="text-muted-foreground text-lg">
        L’espace d’écriture des auteurs de BELEDITION : rédigez, organisez et suivez vos œuvres,
        où que vous soyez.
      </p>
      <div class="flex flex-wrap justify-center gap-3">
        <Button size="lg" as-child>
          <RouterLink :to="{ name: 'register' }">Créer un compte</RouterLink>
        </Button>
        <Button size="lg" variant="outline" as-child>
          <RouterLink :to="{ name: 'login' }">Se connecter</RouterLink>
        </Button>
      </div>
    </section>

    <section class="grid w-full max-w-4xl gap-4 sm:grid-cols-3">
      <article v-for="feature in features"
               :key="feature.title"
               class="bg-card flex flex-col gap-2 rounded-xl border p-6">
        <component :is="feature.icon" class="text-primary size-6" />
        <h2 class="font-semibold">{{ feature.title }}</h2>
        <p class="text-muted-foreground text-sm">{{ feature.text }}</p>
      </article>
    </section>
  </main>
</template>
