<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { BookOpen, ChevronRight, Plus, Settings } from '@lucide/vue';
import {
      Card,
      CardAction,
      CardContent,
      CardDescription,
      CardHeader,
      CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { User } from '@/schemas/userSchema';
import type { Oeuvre } from '@/schemas/oeuvreSchema';
import type { Statistiques } from '@/schemas/statistiquesSchema';
import { useAuth } from '@/composables/useAuth';
import { useOeuvres } from '@/composables/useOeuvres';
import { useEncyclopedie } from '@/composables/useEncyclopedie';
import { useGetUserById } from '@/api/user/useGetUserById';
import { useGetMesStatistiques } from '@/api/statistiques/useGetMesStatistiques';

// Page Profil : consultation seule (identité, statistiques, œuvres récentes).
// La modification du compte se fait dans ParametresPage.
const { user: currentUser } = useAuth();

const user = ref<User | null>(null);
const status = ref<'loading' | 'ready' | 'error'>('loading');

// Même liste que la sidebar et la page Œuvres, déjà triée par date de modification décroissante.
const { oeuvres, loading: oeuvresLoading, fetchOeuvres } = useOeuvres();

const { univers, fiches, status: encyclopedieStatus, fetchEncyclopedie } = useEncyclopedie();

const RECENT_COUNT = 4;
const recentOeuvres = computed(() => oeuvres.value.slice(0, RECENT_COUNT));

const initials = computed(() =>
      user.value ? `${user.value.prenom.charAt(0)}${user.value.nom.charAt(0)}`.toUpperCase() : '',
);

const memberSince = computed(() => {
      if (!user.value) return '';
      const date = new Date(user.value.dateCreation);
      return Number.isNaN(date.getTime())
        ? ''
        : date.toLocaleDateString('fr-BE', { day: 'numeric', month: 'long', year: 'numeric' });
});

const statistiques = ref<Statistiques | null>(null);

// value null : statistique pas encore chargée, ou chargement en échec
interface Stat {
      label: string;
      value: number | null;
}

const stats = computed<Stat[]>(() => [
      { label: 'Œuvres', value: statistiques.value?.nbOeuvres ?? null },
      { label: 'Mots écrits', value: statistiques.value?.nbMots ?? null },
      { label: 'Chapitres', value: statistiques.value?.nbChapitres ?? null },
      { label: 'Scènes', value: statistiques.value?.nbScenes ?? null },
      { label: 'Univers', value: encyclopedieStatus.value === 'ready' ? univers.value.length : null },
      { label: 'Fiches', value: encyclopedieStatus.value === 'ready' ? fiches.value.length : null },
]);

function formatDate(o: Oeuvre) {
      return new Date(o.dateModification ?? o.dateCreation).toLocaleDateString('fr-BE');
}

onMounted(async () => {
      fetchOeuvres();
      fetchEncyclopedie();
      useGetMesStatistiques()
        .then((s) => (statistiques.value = s))
        .catch(() => {}); // Erreur déjà signalée par un toast.

      // Le routeur garantit qu'un utilisateur est connecté (requiresAuth).
      const id = currentUser.value?.id;
      if (!id) {
        status.value = 'error';
        return;
      }
      try {
        user.value = await useGetUserById(id);
        status.value = 'ready';
      } catch {
        status.value = 'error';
      }
});
</script>

<template>
  <main class="mx-auto grid w-full max-w-4xl gap-6 p-3 sm:p-4 md:p-6">
    <h1 class="sr-only">Mon profil</h1>

    <!-- En-tête : identité -->
    <Skeleton v-if="status === 'loading'" class="h-24 w-full rounded-xl" />

    <p v-else-if="status === 'error'" class="text-muted-foreground">
      Votre profil n'a pas pu être chargé.
    </p>

    <Card v-else-if="user">
      <CardContent class="flex flex-wrap items-center gap-4">
        <div class="bg-primary text-primary-foreground flex size-16 shrink-0 items-center justify-center rounded-full text-xl font-semibold"
             aria-hidden="true">
          {{ initials }}
        </div>
        <div class="min-w-0 flex-1">
          <p class="truncate text-xl font-semibold">{{ user.prenom }} {{ user.nom }}</p>
          <p class="text-muted-foreground truncate text-sm">{{ user.email }}</p>
          <p v-if="memberSince" class="text-muted-foreground text-xs">
            Membre depuis le {{ memberSince }}
          </p>
        </div>
        <Button variant="outline" size="sm" as-child class="max-sm:w-full">
          <RouterLink :to="{ name: 'parametres' }">
            <Settings data-icon="inline-start" />
            Paramètres
          </RouterLink>
        </Button>
      </CardContent>
    </Card>

    <!-- Statistiques -->
    <section aria-labelledby="stats-title" class="grid gap-3">
      <h2 id="stats-title" class="text-lg font-semibold">Statistiques</h2>
      <dl class="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card v-for="stat in stats" :key="stat.label" class="gap-1 py-4">
          <CardContent class="grid gap-1 px-4">
            <dt class="text-muted-foreground text-xs font-medium">{{ stat.label }}</dt>
            <dd class="text-2xl font-semibold tabular-nums">
              <template v-if="stat.value !== null">
                {{ stat.value.toLocaleString('fr-BE') }}
              </template>
              <span v-else class="text-muted-foreground/50" title="Indisponible">—</span>
            </dd>
          </CardContent>
        </Card>
      </dl>
    </section>

    <!-- Œuvres récentes -->
    <Card>
      <CardHeader>
        <CardTitle>Œuvres récentes</CardTitle>
        <CardDescription>Dernières œuvres créées ou modifiées.</CardDescription>
        <CardAction v-if="oeuvres.length > RECENT_COUNT">
          <Button variant="ghost" size="sm" as-child>
            <RouterLink :to="{ name: 'oeuvres' }">Tout voir</RouterLink>
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent>
        <div v-if="oeuvresLoading && !oeuvres.length" class="grid gap-2">
          <Skeleton v-for="n in 3" :key="n" class="h-16 w-full rounded-xl" />
        </div>

        <ul v-else-if="recentOeuvres.length" class="-mx-2 grid gap-1">
          <li v-for="oeuvre in recentOeuvres" :key="oeuvre.id">
            <RouterLink :to="{ name: 'oeuvre-detail', params: { id: oeuvre.id } }"
                        class="hover:bg-muted focus-visible:ring-ring flex items-center gap-3 rounded-xl p-2 outline-none focus-visible:ring-2">
              <div class="bg-muted flex aspect-3/4 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md">
                <img v-if="oeuvre.couverturePremiere"
                     :src="oeuvre.couverturePremiere"
                     alt=""
                     class="size-full object-cover"
                     loading="lazy" />
                <BookOpen v-else class="text-muted-foreground size-4 opacity-60" />
              </div>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-medium">{{ oeuvre.titre }}</p>
                <p class="text-muted-foreground truncate text-xs">
                  {{ oeuvre.dateModification ? 'Modifiée le' : 'Créée le' }} {{ formatDate(oeuvre) }}
                </p>
              </div>
              <ChevronRight class="text-muted-foreground size-4 shrink-0" />
            </RouterLink>
          </li>
        </ul>

        <div v-else class="text-muted-foreground flex flex-col items-center gap-4 py-6 text-center text-sm">
          <p>Aucune œuvre pour le moment.</p>
          <Button variant="outline" as-child>
            <RouterLink :to="{ name: 'oeuvre-nouvelle' }">
              <Plus data-icon="inline-start" />
              Créer ma première œuvre
            </RouterLink>
          </Button>
        </div>
      </CardContent>
    </Card>
  </main>
</template>
