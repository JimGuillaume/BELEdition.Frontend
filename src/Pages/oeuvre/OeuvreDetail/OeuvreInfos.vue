<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { Pencil, Trash } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { formatDateOeuvre } from '@/lib/dates';
import type { Oeuvre } from '@/schemas/oeuvreSchema';
import { useChapitres } from '@/composables/useChapitres';

// Titre, résumé et actions de la fiche d'une œuvre.
const props = defineProps<{ oeuvre: Oeuvre }>();
defineEmits<{ delete: [] }>();

// Liste chargée par ChapitreListe, sur la même page.
const { chapitres, status } = useChapitres(() => props.oeuvre.id);

const details = computed(() => {
  const date = formatDateOeuvre(props.oeuvre);
  if (status.value !== 'ready') return date;
  const n = chapitres.value.length;
  return `${n} ${n < 2 ? 'chapitre' : 'chapitres'} · ${date}`;
});
</script>

<template>
  <div class="grid grid-cols-1 justify-items-start gap-4">
    <div class="grid gap-2">
      <h1 class="font-livre text-2xl leading-tight font-semibold wrap-break-word sm:text-4xl">
        {{ oeuvre.titre }}
      </h1>
      <p class="text-muted-foreground text-sm">{{ details }}</p>
    </div>

    <!-- whitespace-pre-line : garde les retours à la ligne saisis par l'auteur. -->
    <p v-if="oeuvre.resume"
       class="font-livre max-w-prose leading-relaxed wrap-break-word whitespace-pre-line">
      {{ oeuvre.resume }}
    </p>
    <p v-else class="text-muted-foreground text-sm">Pas encore de résumé.</p>

    <div class="flex flex-wrap gap-2">
      <Button variant="outline" size="sm" as-child>
        <RouterLink :to="{ name: 'oeuvre-parametres', params: { id: oeuvre.id } }">
          <Pencil data-icon="inline-start" />
          Modifier
        </RouterLink>
      </Button>
      <Button variant="ghost"
              size="sm"
              class="hover:text-destructive"
              aria-label="Supprimer l'œuvre"
              @click="$emit('delete')">
        <Trash data-icon="inline-start" />
        Supprimer
      </Button>
    </div>
  </div>
</template>
