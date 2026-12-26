<script setup lang="ts">
import { computed, ref } from 'vue';
import { ChevronDown, Search, X } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import StatutBadge from '@/components/StatutBadge.vue';
import { STATUT_CODES, STATUTS, type StatutCode } from '@/lib/statuts';
import type { Oeuvre } from '@/schemas/oeuvreSchema';
import { useRecapitulatif, type RecapLigne } from '@/composables/useRecapitulatif';

// Tableau récapitulatif filtrable de l'œuvre active (F-MET-03, wireframe 7.1) :
// PC = tableau ; tablette = même tableau défilant horizontalement ; smartphone = liste dépliable.
const props = defineProps<{ oeuvre: Oeuvre | null }>();

const oeuvreId = computed(() => props.oeuvre?.id ?? null);
const { lignes, loading } = useRecapitulatif(oeuvreId);

// --- Filtres ---
const recherche = ref('');
const type = ref<'tous' | RecapLigne['type']>('tous');
const statut = ref<'tous' | StatutCode>('tous');

const filtresActifs = computed(
  () => recherche.value.trim() !== '' || type.value !== 'tous' || statut.value !== 'tous',
);

function reinitialiser() {
  recherche.value = '';
  type.value = 'tous';
  statut.value = 'tous';
}

// Recherche insensible à la casse et aux accents, sur le texte et les éléments liés.
const normaliser = (s: string) =>
  s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

const lignesFiltrees = computed(() => {
  const q = normaliser(recherche.value.trim());
  return lignes.value.filter((l) => {
    if (type.value !== 'tous' && l.type !== type.value) return false;
    if (statut.value !== 'tous' && l.statut !== statut.value) return false;
    if (!q) return true;
    const texte = [
      l.titre,
      l.chapitre ?? '',
      l.resume ?? '',
      ...l.personnages,
      ...l.objets,
      ...l.lieux,
      ...l.evenements,
      ...l.univers,
    ].join(' ');
    return normaliser(texte).includes(q);
  });
});

// Colonnes des éléments liés, partagées par le tableau et la liste mobile.
const colonnesLiees = [
  { cle: 'personnages', libelle: 'Personnages' },
  { cle: 'objets', libelle: 'Objets' },
  { cle: 'lieux', libelle: 'Lieux' },
  { cle: 'evenements', libelle: 'Événements' },
  { cle: 'univers', libelle: 'Univers' },
] as const;

const selectClass =
  'bg-input/30 border-input focus-visible:border-ring focus-visible:ring-ring/50 h-9 rounded-4xl border px-3 text-sm outline-none focus-visible:ring-3';
</script>

<template>
  <section aria-labelledby="recap-titre" class="grid gap-3">
    <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h2 id="recap-titre" class="text-lg font-semibold">
        Récapitulatif
        <span v-if="oeuvre" class="text-muted-foreground font-normal">— {{ oeuvre.titre }}</span>
      </h2>
      <p v-if="oeuvre && lignes.length" class="text-muted-foreground text-xs" aria-live="polite">
        {{ lignesFiltrees.length }} / {{ lignes.length }} élément(s)
      </p>
    </div>

    <p v-if="!oeuvre" class="text-muted-foreground rounded-2xl border border-dashed p-6 text-center text-sm">
      Sélectionnez une œuvre pour afficher son récapitulatif.
    </p>

    <template v-else>
      <!-- Filtres -->
      <div class="flex flex-wrap items-center gap-2" role="search">
        <div class="relative min-w-48 flex-1">
          <Search class="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            v-model="recherche"
            type="search"
            placeholder="Rechercher (titre, résumé, personnage, lieu…)"
            aria-label="Rechercher dans le récapitulatif"
            class="pl-9"
          />
        </div>
        <select v-model="type" :class="selectClass" aria-label="Filtrer par type">
          <option value="tous">Chapitres et scènes</option>
          <option value="chapitre">Chapitres</option>
          <option value="scene">Scènes</option>
        </select>
        <select v-model="statut" :class="selectClass" aria-label="Filtrer par statut">
          <option value="tous">Tous les statuts</option>
          <option v-for="code in STATUT_CODES" :key="code" :value="code">
            {{ STATUTS[code].libelle }}
          </option>
        </select>
        <Button v-if="filtresActifs" variant="ghost" size="sm" @click="reinitialiser">
          <X data-icon="inline-start" />
          Réinitialiser
        </Button>
      </div>

      <div v-if="loading" class="grid gap-2">
        <Skeleton v-for="n in 4" :key="n" class="h-10 rounded-xl" />
      </div>

      <p
        v-else-if="!lignesFiltrees.length"
        class="text-muted-foreground rounded-2xl border border-dashed p-6 text-center text-sm"
      >
        {{
          lignes.length
            ? 'Aucun élément ne correspond aux filtres.'
            : 'Cette œuvre ne contient encore aucun chapitre ni aucune scène.'
        }}
      </p>

      <template v-else>
        <!-- Tablette et PC (≥ 768 px) : tableau, défilement horizontal si la place manque -->
        <div class="hidden overflow-x-auto rounded-2xl border md:block">
          <table class="w-full min-w-[60rem] text-left text-sm">
            <thead class="bg-muted/50 text-muted-foreground text-xs">
              <tr>
                <th scope="col" class="px-3 py-2 font-medium">Élément</th>
                <th scope="col" class="px-3 py-2 font-medium">Statut</th>
                <th scope="col" class="w-1/4 px-3 py-2 font-medium">Résumé</th>
                <th v-for="c in colonnesLiees" :key="c.cle" scope="col" class="px-3 py-2 font-medium">
                  {{ c.libelle }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="l in lignesFiltrees" :key="l.id" class="border-t align-top">
                <th scope="row" class="px-3 py-2 font-medium" :class="{ 'pl-7': l.type === 'scene' }">
                  <span class="text-muted-foreground block text-xs font-normal">
                    {{ l.type === 'chapitre' ? 'Chapitre' : `Scène · ${l.chapitre ?? ''}` }}
                  </span>
                  {{ l.titre }}
                </th>
                <td class="px-3 py-2"><StatutBadge :statut="l.statut" compact /></td>
                <td class="text-muted-foreground px-3 py-2">
                  <span class="line-clamp-3">{{ l.resume || '—' }}</span>
                </td>
                <td v-for="c in colonnesLiees" :key="c.cle" class="px-3 py-2">
                  {{ l[c.cle].length ? l[c.cle].join(', ') : '—' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Smartphone (< 768 px) : liste dépliable -->
        <ul class="grid gap-2 md:hidden">
          <li v-for="l in lignesFiltrees" :key="l.id">
            <Collapsible v-slot="{ open }" class="rounded-2xl border">
              <CollapsibleTrigger
                class="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm"
                :class="{ 'pl-6': l.type === 'scene' }"
              >
                <span class="min-w-0 flex-1">
                  <span class="text-muted-foreground block text-xs">
                    {{ l.type === 'chapitre' ? 'Chapitre' : 'Scène' }}
                  </span>
                  <span class="block truncate font-medium">{{ l.titre }}</span>
                </span>
                <StatutBadge :statut="l.statut" compact />
                <ChevronDown class="size-4 shrink-0 transition-transform" :class="{ 'rotate-180': open }" />
              </CollapsibleTrigger>
              <CollapsibleContent>
                <dl class="grid gap-2 border-t px-3 py-3 text-sm">
                  <div>
                    <dt class="text-muted-foreground text-xs">Résumé</dt>
                    <dd>{{ l.resume || '—' }}</dd>
                  </div>
                  <div v-for="c in colonnesLiees" :key="c.cle">
                    <dt class="text-muted-foreground text-xs">{{ c.libelle }}</dt>
                    <dd>{{ l[c.cle].length ? l[c.cle].join(', ') : '—' }}</dd>
                  </div>
                </dl>
              </CollapsibleContent>
            </Collapsible>
          </li>
        </ul>
      </template>
    </template>
  </section>
</template>