<script setup lang="ts">
import { computed, ref } from 'vue';
import { ChevronsUpDown, X } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { normaliser } from '@/lib/encyclopedie';

// Liste déroulante à cocher, filtrable. Le modèle contient les ids cochés.
export interface OptionACocher {
  id: string;
  label: string;
  // Précision affichée à droite et prise en compte par le filtre (ex. « Lieu »).
  detail?: string;
}

const props = defineProps<{
  // Id du bouton, pour le relier à un <Label for>.
  id: string;
  options: OptionACocher[];
  placeholder: string;
  // Message quand il n'y a aucune option.
  vide: string;
  loading?: boolean;
}>();
const selection = defineModel<string[]>({ required: true });

const filtre = ref('');

const visibles = computed(() => {
  const recherche = normaliser(filtre.value.trim());
  return props.options.filter((o) =>
    normaliser(`${o.label} ${o.detail ?? ''}`).includes(recherche),
  );
});

const cochees = computed(() => props.options.filter((o) => selection.value.includes(o.id)));

function basculer(id: string) {
  selection.value = selection.value.includes(id)
    ? selection.value.filter((x) => x !== id)
    : [...selection.value, id];
}
</script>

<template>
  <div class="grid gap-2">
    <Popover @update:open="filtre = ''">
      <PopoverTrigger as-child>
        <Button :id="id" type="button" variant="outline" class="w-full justify-between font-normal">
          <span :class="{ 'text-muted-foreground': !selection.length }">
            {{ selection.length ? `Sélection : ${selection.length}` : placeholder }}
          </span>
          <ChevronsUpDown class="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" class="w-(--reka-popover-trigger-width) min-w-64 gap-2 p-2">
        <Input v-if="options.length" v-model="filtre" placeholder="Filtrer…" aria-label="Filtrer" />

        <p v-if="!visibles.length" class="text-muted-foreground px-2 py-4 text-center">
          {{ loading ? 'Chargement…' : options.length ? 'Aucun résultat.' : vide }}
        </p>
        <ul v-else class="max-h-64 overflow-y-auto">
          <li v-for="option in visibles" :key="option.id">
            <label class="hover:bg-muted has-focus-visible:bg-muted flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5">
              <input type="checkbox"
                     class="accent-primary size-4 shrink-0"
                     :checked="selection.includes(option.id)"
                     @change="basculer(option.id)" />
              <span class="min-w-0 flex-1 truncate">{{ option.label }}</span>
              <span v-if="option.detail" class="text-muted-foreground text-xs">
                {{ option.detail }}
              </span>
            </label>
          </li>
        </ul>
      </PopoverContent>
    </Popover>

    <ul v-if="cochees.length" class="flex flex-wrap gap-1.5">
      <li v-for="option in cochees"
          :key="option.id"
          class="bg-secondary text-secondary-foreground flex max-w-full items-center gap-1 rounded-full py-0.5 pr-1 pl-2.5 text-xs">
        <span class="truncate">{{ option.label }}</span>
        <button type="button"
                class="hover:bg-foreground/10 focus-visible:ring-ring rounded-full p-0.5 outline-none focus-visible:ring-2"
                :aria-label="`Retirer ${option.label}`"
                @click="basculer(option.id)">
          <X class="size-3" />
        </button>
      </li>
    </ul>
  </div>
</template>
