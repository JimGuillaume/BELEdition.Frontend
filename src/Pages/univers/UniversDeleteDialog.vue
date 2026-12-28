<script setup lang="ts">
import { ref, watch } from 'vue';
import { Trash } from '@lucide/vue';
import { toast } from 'vue-sonner';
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
import type { Univers } from '@/schemas/encyclopedieSchema';
import { useDeleteUnivers } from '@/api/univers/useDeleteUnivers';

const props = defineProps<{ univers: Univers }>();
const open = defineModel<boolean>('open', { required: true });
const emit = defineEmits<{ deleted: [id: string, avecFiches: boolean] }>();

const deleting = ref(false);
const avecFiches = ref(false);

// Décoché à chaque ouverture : supprimer les fiches doit rester un choix explicite.
watch(open, (ouvert) => {
  if (ouvert) avecFiches.value = false;
});

async function confirmDelete() {
  deleting.value = true;
  try {
    await useDeleteUnivers(props.univers.id, avecFiches.value);
    toast.success(`Univers « ${props.univers.nom} » supprimé`);
    emit('deleted', props.univers.id, avecFiches.value);
    open.value = false;
  } catch {
    // Erreur déjà signalée par un toast ; la boîte reste ouverte pour réessayer.
  } finally {
    deleting.value = false;
  }
}

// Empêche la fermeture (Échap, clic extérieur) pendant la suppression.
function onOpenChange(value: boolean) {
  if (!deleting.value) open.value = value;
}
</script>

<template>
  <AlertDialog :open="open" @update:open="onOpenChange">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogMedia class="bg-destructive/10 text-destructive">
          <Trash />
        </AlertDialogMedia>
        <AlertDialogTitle>Supprimer cet univers ?</AlertDialogTitle>
        <AlertDialogDescription>
          « {{ univers.nom }} » disparaîtra de votre encyclopédie. Ses fiches sont conservées, sauf
          si vous cochez la case ci-dessous.
        </AlertDialogDescription>
      </AlertDialogHeader>

      <label class="flex cursor-pointer items-start gap-2 text-sm">
        <input v-model="avecFiches"
               type="checkbox"
               class="accent-primary mt-0.5 size-4 shrink-0"
               :disabled="deleting" />
        <span>
          Supprimer aussi ses fiches
          <span class="text-muted-foreground block text-xs">
            Celles qui sont dans un autre univers sont conservées.
          </span>
        </span>
      </label>

      <AlertDialogFooter>
        <AlertDialogCancel :disabled="deleting">Annuler</AlertDialogCancel>
        <!-- Button simple plutôt qu'AlertDialogAction, qui fermerait la boîte avant la fin de l'appel. -->
        <Button variant="destructive" :disabled="deleting" @click="confirmDelete">
          {{ deleting ? 'Suppression…' : 'Supprimer' }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
