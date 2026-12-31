<script setup lang="ts">
import { computed } from 'vue';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

// Une barre par mois, sans librairie de graphiques.
const props = defineProps<{
  titre: string;
  points: { annee: number; mois: number; valeur: number }[];
}>();

const total = computed(() => props.points.reduce((somme, p) => somme + p.valeur, 0));
// Au moins 1 : pas de division par zéro quand il n'y a aucune donnée.
const max = computed(() => Math.max(1, ...props.points.map((p) => p.valeur)));

const barres = computed(() =>
  props.points.map((p) => {
    const date = new Date(p.annee, p.mois - 1, 1);
    return {
      cle: `${p.annee}-${p.mois}`,
      valeur: p.valeur,
      hauteur: `${(p.valeur / max.value) * 100}%`,
      court: date.toLocaleDateString('fr-BE', { month: 'narrow' }),
      long: date.toLocaleDateString('fr-BE', { month: 'long', year: 'numeric' }),
    };
  }),
);
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ titre }}</CardTitle>
      <CardDescription>{{ total.toLocaleString('fr-BE') }} sur 12 mois</CardDescription>
    </CardHeader>
    <CardContent>
      <TooltipProvider :delay-duration="0">
        <div class="flex gap-2">
          <!-- Échelle : maximum en haut, 0 en bas -->
          <div aria-hidden="true"
               class="text-muted-foreground flex h-36 flex-col justify-between text-right text-xs tabular-nums">
            <span class="-translate-y-1/2">{{ max.toLocaleString('fr-BE') }}</span>
            <span class="translate-y-1/2">0</span>
          </div>

          <ul class="grid min-w-0 flex-1 grid-cols-12">
            <li v-for="b in barres" :key="b.cle">
              <Tooltip>
                <!-- Toute la colonne réagit au survol, pas seulement la barre. -->
                <TooltipTrigger as-child>
                  <button type="button"
                          :aria-label="`${b.long} : ${b.valeur}`"
                          class="group focus-visible:ring-ring block w-full cursor-default rounded-sm outline-none focus-visible:ring-2">
                    <span class="border-border flex h-36 items-end justify-center border-t border-b">
                      <span class="bg-chart-3 w-3/5 max-w-6 rounded-t group-hover:opacity-75"
                            :style="{ height: b.hauteur }" />
                    </span>
                    <span class="text-muted-foreground mt-1.5 block text-center text-xs uppercase">
                      {{ b.court }}
                    </span>
                  </button>
                </TooltipTrigger>
                <TooltipContent>{{ b.long }} : {{ b.valeur.toLocaleString('fr-BE') }}</TooltipContent>
              </Tooltip>
            </li>
          </ul>
        </div>
      </TooltipProvider>
    </CardContent>
  </Card>
</template>
