<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink, type RouteLocationRaw } from 'vue-router';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetStatistiquesGlobales } from '@/api/admin/useGetStatistiquesGlobales';
import { useAuth } from '@/composables/useAuth';
import { Permissions } from '@/lib/permissions';
import type { StatistiquesGlobales } from '@/schemas/statistiquesGlobalesSchema';
import GraphiqueMensuel from '@/Pages/admin/tableau-de-bord/GraphiqueMensuel.vue';

// Tableau de bord du back-office (cahier des charges 7.2 et 8).
const { hasPermission } = useAuth();

const stats = ref<StatistiquesGlobales | null>(null);
const status = ref<'loading' | 'ready' | 'error'>('loading');

async function load() {
  status.value = 'loading';
  try {
    stats.value = await useGetStatistiquesGlobales();
    status.value = 'ready';
  } catch {
    status.value = 'error';
  }
}
onMounted(load);

const nombre = (n: number) => n.toLocaleString('fr-BE');
// En français, 0 et 1 sont au singulier.
const compte = (n: number, singulier: string, pluriel = `${singulier}s`) =>
  `${nombre(n)} ${n < 2 ? singulier : pluriel}`;

// valeur null : pas encore disponible
interface Indicateur {
  label: string;
  valeur: number | null;
  detail: string;
  to?: RouteLocationRaw;
}

const indicateurs = computed<Indicateur[]>(() => {
  if (!stats.value) return [];
  const { totaux: t, corbeille: c } = stats.value;
  return [
    {
      label: 'Auteurs',
      valeur: t.nbAuteurs,
      detail: compte(t.nbAuteursSuspendus, 'suspendu'),
      to: hasPermission(Permissions.UtilisateurGerer) ? { name: 'admin-utilisateurs' } : undefined,
    },
    {
      label: 'Auteurs actifs',
      valeur: t.nbAuteursActifs,
      detail: 'Ont écrit dans les 30 derniers jours',
    },
    // TODO : à brancher quand la table Paiements existera (F-ADM-06).
    { label: 'Paiements en retard', valeur: null, detail: 'Pas encore disponible' },
    { label: 'Œuvres', valeur: t.nbOeuvres, detail: 'De tous les auteurs' },
    { label: 'Mots écrits', valeur: t.nbMots, detail: 'Dans toutes les scènes' },
    {
      label: 'Corbeille',
      valeur: c.nbOeuvres + c.nbChapitres + c.nbScenes + c.nbUnivers + c.nbFiches,
      // Détail par type : supprimer une œuvre supprime aussi ses chapitres et ses scènes.
      detail: [
        compte(c.nbOeuvres, 'œuvre'),
        compte(c.nbChapitres, 'chapitre'),
        compte(c.nbScenes, 'scène'),
        compte(c.nbUnivers, 'univers', 'univers'),
        compte(c.nbFiches, 'fiche'),
      ].join(', '),
      to: hasPermission(Permissions.CorbeilleRestaurer) ? { name: 'admin-corbeille' } : undefined,
    },
  ];
});

const inscriptions = computed(
  () => stats.value?.activite.map((a) => ({ ...a, valeur: a.nbInscriptions })) ?? [],
);
const oeuvres = computed(
  () => stats.value?.activite.map((a) => ({ ...a, valeur: a.nbOeuvres })) ?? [],
);
</script>

<template>
  <div class="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-6">
    <h1 class="text-2xl font-semibold">Tableau de bord</h1>

    <div v-if="status === 'loading'" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <Skeleton v-for="n in 6" :key="n" class="h-28 rounded-xl" />
    </div>

    <div v-else-if="status === 'error'" class="space-y-3">
      <p class="text-muted-foreground">Les statistiques n'ont pas pu être chargées.</p>
      <Button variant="outline" size="sm" @click="load">Réessayer</Button>
    </div>

    <template v-else>
      <dl class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Card
          v-for="i in indicateurs"
          :key="i.label"
          class="relative gap-1 py-4"
          :class="{ 'hover:bg-muted/50': i.to }"
        >
          <CardContent class="grid gap-1 px-4">
            <dt class="text-muted-foreground text-sm font-medium">
              <!-- Lien « étiré » : son ::after rend toute la carte cliquable. -->
              <RouterLink
                v-if="i.to"
                :to="i.to"
                class="focus-visible:after:ring-ring outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2"
              >
                {{ i.label }}
              </RouterLink>
              <template v-else>{{ i.label }}</template>
            </dt>
            <dd class="text-3xl font-semibold">
              <template v-if="i.valeur !== null">{{ nombre(i.valeur) }}</template>
              <span v-else class="text-muted-foreground/50">—</span>
            </dd>
            <dd class="text-muted-foreground text-xs">{{ i.detail }}</dd>
          </CardContent>
        </Card>
      </dl>

      <div class="grid gap-3 lg:grid-cols-2">
        <GraphiqueMensuel titre="Nouveaux auteurs" :points="inscriptions" />
        <GraphiqueMensuel titre="Nouvelles œuvres" :points="oeuvres" />
      </div>
    </template>
  </div>
</template>
