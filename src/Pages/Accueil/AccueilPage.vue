<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { ArrowRight, BookOpen, Plus } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import StatutBadge from '@/components/StatutBadge.vue';
import { STATUT_PAR_DEFAUT } from '@/lib/statuts';
import type { Oeuvre } from '@/schemas/oeuvreSchema';
import { useOeuvres } from '@/composables/useOeuvres';
import RecapitulatifOeuvre from '@/Pages/Accueil/RecapitulatifOeuvre.vue';

// L'en-tête (S'abonner, profil, déconnexion) est dans AppMenubar.
const route = useRoute();
const router = useRouter();

// Même liste que la sidebar et la page Œuvres (triée par date de modification décroissante).
const { oeuvres, loading, fetchOeuvres } = useOeuvres();
onMounted(fetchOeuvres);

// Œuvre active : gardée dans l'URL (?oeuvre=…) pour survivre au rechargement et au retour arrière
// par défaut, la plus récemment modifiée.
const oeuvreActive = computed<Oeuvre | null>(() => {
    const id = route.query.oeuvre;
    return oeuvres.value.find((o) => o.id === id) ?? oeuvres.value[0] ?? null;
});

function activer(oeuvre: Oeuvre) {
    router.replace({ query: { ...route.query, oeuvre: oeuvre.id } });
}

function formatDate(o: Oeuvre) {
    return new Date(o.dateModification ?? o.dateCreation).toLocaleDateString('fr-BE');
}
</script>

<template>
  <main class="grid gap-6 p-3 sm:p-4 md:gap-8 md:p-6">
    <section aria-labelledby="oeuvres-titre" class="grid gap-4">
      <div class="flex items-center justify-between gap-3">
        <h1 id="oeuvres-titre" class="text-xl font-semibold sm:text-2xl">Mes œuvres</h1>
        <Button as-child>
          <RouterLink :to="{ name: 'oeuvre-nouvelle' }">
            <Plus data-icon="inline-start" />
            Nouvelle œuvre
          </RouterLink>
        </Button>
      </div>

      <!-- Smartphone : 1 colonne ; tablette : 2 ; PC (≥ 1200 px) : autant que la place le permet -->
      <div class="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 min-[1200px]:grid-cols-[repeat(auto-fill,minmax(16rem,1fr))]">
        <template v-if="loading && !oeuvres.length">
          <Skeleton v-for="n in 3" :key="n" class="h-32 rounded-2xl" />
        </template>

        <Card v-for="oeuvre in oeuvres"
              :key="oeuvre.id"
              class="relative gap-3 py-4 transition-shadow hover:shadow-md"
              :class="oeuvreActive?.id === oeuvre.id ? 'ring-primary ring-2' : 'hover:ring-primary/50 hover:ring-1'">
          <CardHeader class="flex items-start gap-3 px-4">
            <div class="bg-muted flex h-16 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md">
              <img v-if="oeuvre.couverturePremiere"
                   :src="oeuvre.couverturePremiere"
                   :alt="`Couverture de ${oeuvre.titre}`"
                   class="size-full object-cover"
                   loading="lazy" />
              <BookOpen v-else class="text-muted-foreground size-5" />
            </div>
            <div class="grid min-w-0 flex-1 gap-1.5">
              <CardTitle class="line-clamp-2 text-base">
                <!-- Bouton « étiré » : un clic sur la carte rend l'œuvre active -->
                <button type="button"
                        class="text-left outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:ring-2 focus-visible:after:ring-ring"
                        :aria-pressed="oeuvreActive?.id === oeuvre.id"
                        @click="activer(oeuvre)">
                  {{ oeuvre.titre }}
                </button>
              </CardTitle>
              <StatutBadge :statut="oeuvre.statut ?? STATUT_PAR_DEFAUT" class="w-fit" />
            </div>
          </CardHeader>
          <CardContent class="grid gap-2 px-4">
            <p v-if="oeuvre.resume" class="text-muted-foreground line-clamp-2 text-sm">{{ oeuvre.resume }}</p>
            <div class="flex items-center justify-between gap-2">
              <CardDescription class="text-xs">
                {{ oeuvre.dateModification ? 'Modifiée le' : 'Créée le' }} {{ formatDate(oeuvre) }}
              </CardDescription>
              <!-- relative z-10 : reste cliquable au-dessus du bouton étiré -->
              <Button variant="ghost" size="sm" class="relative z-10" as-child>
                <RouterLink :to="{ name: 'oeuvre-detail', params: { id: oeuvre.id } }">
                  Ouvrir
                  <ArrowRight data-icon="inline-end" />
                </RouterLink>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div v-if="!loading && !oeuvres.length"
           class="text-muted-foreground flex flex-col items-center gap-4 py-10 text-center text-sm">
        <p>Aucune œuvre pour le moment.</p>
        <Button variant="outline" as-child>
          <RouterLink :to="{ name: 'oeuvre-nouvelle' }">
            <Plus data-icon="inline-start" />
            Créer ma première œuvre
          </RouterLink>
        </Button>
      </div>
    </section>

    <RecapitulatifOeuvre v-if="oeuvres.length" :oeuvre="oeuvreActive" />
  </main>
</template>
