<script setup lang="ts">
import { computed, ref } from 'vue';
import { toast } from 'vue-sonner';
import { ArchiveRestore } from '@lucide/vue';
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
import { useRestaurerElement } from '@/api/corbeille/useRestaurerElement';
import type { ElementCorbeille } from '@/schemas/corbeilleSchema';

const props = defineProps<{ element: ElementCorbeille | null }>();
const open = defineModel<boolean>('open', { required: true });
// echec : la liste affichée n'est peut-être plus à jour.
const emit = defineEmits<{ restaure: [element: ElementCorbeille]; echec: [] }>();

const enCours = ref(false);

const compte = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;

const description = computed(() => {
  const e = props.element;
  if (!e) return '';
  const avec = [
    e.nbChapitres && compte(e.nbChapitres, 'chapitre'),
    e.nbScenes && compte(e.nbScenes, 'scène'),
    e.nbFiches && compte(e.nbFiches, 'fiche'),
  ].filter(Boolean);
  const base = 'Cet élément reprendra sa place chez son auteur.';
  return avec.length
    ? `${base} Supprimés en même temps, seront aussi restaurés : ${avec.join(' et ')}.`
    : base;
});

async function confirmer() {
  const element = props.element;
  if (!element) return;
  enCours.value = true;
  try {
    await useRestaurerElement(element.type, element.id);
    toast.success(`Restauration de « ${element.titre} » effectuée`);
    emit('restaure', element);
  } catch {
    // Erreur déjà signalée par un toast.
    emit('echec');
  } finally {
    enCours.value = false;
    open.value = false;
  }
}

// Empêche la fermeture pendant la restauration.
function onOpenChange(value: boolean) {
  if (!enCours.value) open.value = value;
}
</script>

<template>
  <AlertDialog :open="open" @update:open="onOpenChange">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogMedia><ArchiveRestore /></AlertDialogMedia>
        <AlertDialogTitle>Restaurer « {{ element?.titre }} » ?</AlertDialogTitle>
        <AlertDialogDescription>{{ description }}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel :disabled="enCours">Annuler</AlertDialogCancel>
        <!-- Button simple plutôt qu'AlertDialogAction, qui fermerait la boîte avant la fin de l'appel. -->
        <Button :disabled="enCours" @click="confirmer">
          {{ enCours ? 'Restauration…' : 'Restaurer' }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
