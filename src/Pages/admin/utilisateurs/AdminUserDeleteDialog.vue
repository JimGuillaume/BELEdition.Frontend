<script setup lang="ts">
import { computed, ref } from 'vue';
import { UserX } from '@lucide/vue';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDeleteUser } from '@/api/user/useDeleteUser';

// F-ADM-03 : suppression par un administrateur, confirmée en retapant l'e-mail.
const props = defineProps<{ userId: string; email: string; fullName: string }>();
const open = defineModel<boolean>('open', { required: true });
const emit = defineEmits<{ deleted: [] }>();

const confirmation = ref('');
const deleting = ref(false);

const canDelete = computed(
  () => confirmation.value.trim().toLowerCase() === props.email.toLowerCase(),
);

async function confirmDelete() {
  if (!canDelete.value) return;
  deleting.value = true;
  try {
    await useDeleteUser(props.userId);
    emit('deleted');
    open.value = false;
  } catch {
    // Erreur déjà signalée par un toast ; la boîte reste ouverte pour réessayer.
  } finally {
    deleting.value = false;
  }
}

// Empêche la fermeture pendant la suppression ; vide la saisie à la fermeture.
function onOpenChange(value: boolean) {
  if (deleting.value) return;
  open.value = value;
  if (!value) confirmation.value = '';
}
</script>

<template>
  <AlertDialog :open="open" @update:open="onOpenChange">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogMedia class="bg-destructive/10 text-destructive">
          <UserX />
        </AlertDialogMedia>
        <AlertDialogTitle>Supprimer le compte de {{ fullName }} ?</AlertDialogTitle>
        <AlertDialogDescription>
          Ses données personnelles seront anonymisées et il ne pourra plus se connecter.
          Cette action est irréversible.
        </AlertDialogDescription>
      </AlertDialogHeader>

      <div class="grid gap-2">
        <Label for="admin-delete-confirmation">
          Tapez <span class="font-semibold">{{ email }}</span> pour confirmer
        </Label>
        <Input
          id="admin-delete-confirmation"
          v-model="confirmation"
          autocomplete="off"
          :disabled="deleting"
          @keydown.enter.prevent="confirmDelete"
        />
      </div>

      <AlertDialogFooter>
        <AlertDialogCancel :disabled="deleting">Annuler</AlertDialogCancel>
        <!-- Button simple plutôt qu'AlertDialogAction, qui fermerait la boîte avant la fin de l'appel. -->
        <Button variant="destructive" :disabled="deleting || !canDelete" @click="confirmDelete">
          {{ deleting ? 'Suppression…' : 'Supprimer le compte' }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
