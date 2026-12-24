<script setup lang="ts">
import { ref, watch } from 'vue';
import { BookOpen } from '@lucide/vue';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useChapitres } from '@/composables/useChapitres';
import { useOeuvres } from '@/composables/useOeuvres';

// Choix de l'œuvre puis du chapitre auquel rattacher une scène libre.
const props = defineProps<{
  // Doit rejeter (throw) en cas d'échec pour que la boîte reste ouverte.
  rattacher: (oeuvreId: string, chapitreId: string) => Promise<void>;
}>();
const open = defineModel<boolean>('open', { required: true });

// Liste déjà chargée par la sidebar.
const { oeuvres } = useOeuvres();

const oeuvreId = ref('');
const chapitreId = ref('');
const saving = ref(false);

const { chapitres, status, fetchChapitres } = useChapitres(oeuvreId);

watch(open, (value) => {
  if (value) oeuvreId.value = '';
});

watch(oeuvreId, (id) => {
  chapitreId.value = '';
  if (id) void fetchChapitres();
});

async function confirm() {
  saving.value = true;
  try {
    await props.rattacher(oeuvreId.value, chapitreId.value);
    open.value = false;
  } catch {
    // Erreur déjà signalée par un toast ; la boîte reste ouverte pour réessayer.
  } finally {
    saving.value = false;
  }
}

// Empêche la fermeture (Échap) pendant l'enregistrement.
function onOpenChange(value: boolean) {
  if (!saving.value) open.value = value;
}

const selectClass =
  'border-input bg-background focus-visible:ring-ring h-9 w-full rounded-md border px-3 text-sm outline-none focus-visible:ring-2 disabled:opacity-50';
</script>

<template>
  <AlertDialog :open="open" @update:open="onOpenChange">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogMedia><BookOpen /></AlertDialogMedia>
        <AlertDialogTitle>Rattacher à un chapitre</AlertDialogTitle>
        <AlertDialogDescription>
          La scène sera ajoutée à la fin du chapitre choisi.
        </AlertDialogDescription>
      </AlertDialogHeader>

      <div class="grid gap-4">
        <div class="grid gap-2">
          <Label for="rattacher-oeuvre">Œuvre</Label>
          <select
            id="rattacher-oeuvre"
            v-model="oeuvreId"
            :class="selectClass"
            :disabled="saving || !oeuvres.length"
          >
            <option value="" disabled>
              {{ oeuvres.length ? 'Choisir une œuvre' : 'Aucune œuvre' }}
            </option>
            <option v-for="oeuvre in oeuvres" :key="oeuvre.id" :value="oeuvre.id">
              {{ oeuvre.titre }}
            </option>
          </select>
        </div>

        <div v-if="oeuvreId" class="grid gap-2">
          <Label for="rattacher-chapitre">Chapitre</Label>
          <p v-if="status !== 'ready'" class="text-muted-foreground text-sm">
            {{ status === 'loading' ? 'Chargement…' : "Les chapitres n'ont pas pu être chargés." }}
          </p>
          <p v-else-if="!chapitres.length" class="text-muted-foreground text-sm">
            Cette œuvre n'a pas encore de chapitre.
          </p>
          <select
            v-else
            id="rattacher-chapitre"
            v-model="chapitreId"
            :class="selectClass"
            :disabled="saving"
          >
            <option value="" disabled>Choisir un chapitre</option>
            <option v-for="chapitre in chapitres" :key="chapitre.id" :value="chapitre.id">
              {{ chapitre.titre }}
            </option>
          </select>
        </div>
      </div>

      <AlertDialogFooter>
        <AlertDialogCancel :disabled="saving">Annuler</AlertDialogCancel>
        <!-- Button simple plutôt qu'AlertDialogAction, qui fermerait la boîte avant la fin de l'appel. -->
        <Button :disabled="saving || !chapitreId" @click="confirm">
          {{ saving ? 'Rattachement…' : 'Rattacher' }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
