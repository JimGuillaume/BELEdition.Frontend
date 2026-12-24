<script setup lang="ts">
import { ref } from 'vue';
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
import type { Scene } from '@/schemas/sceneSchema';

const props = defineProps<{
  scene: Scene | null;
  // Doit rejeter (throw) en cas d'échec pour que la boîte reste ouverte.
  supprimer: (id: string) => Promise<void>;
}>();
const open = defineModel<boolean>('open', { required: true });

const deleting = ref(false);

async function confirmDelete() {
  if (!props.scene) return;
  deleting.value = true;
  try {
    const { id, titre } = props.scene;
    await props.supprimer(id);
    toast.success(`« ${titre} » a été supprimée`);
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
        <AlertDialogTitle>Supprimer cette scène ?</AlertDialogTitle>
        <AlertDialogDescription>
          « {{ scene?.titre }} » et tout son texte seront supprimés. Cette action est irréversible.
        </AlertDialogDescription>
      </AlertDialogHeader>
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
