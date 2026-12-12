<script setup lang="ts">
import { reactive, ref } from 'vue';
import { toast } from 'vue-sonner';
import { z } from 'zod';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  ChangePasswordFormSchema,
  emptyChangePasswordForm,
  type ChangePasswordFormValues,
} from '@/schemas/authSchema';
import { useAuth } from '@/composables/useAuth';
import { getFieldErrors, getProblemMessage, isUnexpectedError } from '@/lib/problemDetails';
import PasswordInput from '@/Pages/auth/PasswordInput.vue';

const { changePassword } = useAuth();

type Field = keyof ChangePasswordFormValues;

const form = reactive<ChangePasswordFormValues>(emptyChangePasswordForm());
const errors = reactive<Partial<Record<Field, string>>>({});
const formError = ref<string | null>(null);
const saving = ref(false);

const fields = [
  { field: 'motDePasseActuel', label: 'Mot de passe actuel', autocomplete: 'current-password' },
  { field: 'nouveauMotDePasse', label: 'Nouveau mot de passe', autocomplete: 'new-password' },
  {
    field: 'confirmation',
    label: 'Confirmer le nouveau mot de passe',
    autocomplete: 'new-password',
  },
] as const;

function clearErrors() {
  for (const key of Object.keys(errors) as Field[]) delete errors[key];
  formError.value = null;
}

// 400 : erreur sous le champ concerné (mot de passe actuel incorrect, nouveau mot de passe invalide).
// 423 (verrouillé) ou autre 400 : message général.
function applyServerErrors(error: unknown) {
  if (isUnexpectedError(error)) return; // déjà signalé par un toast
  const fieldErrors = Object.entries(getFieldErrors(error)).filter(([key]) => key in form);
  if (fieldErrors.length === 0) {
    formError.value = getProblemMessage(error) ?? 'Impossible de changer le mot de passe.';
    return;
  }
  for (const [key, msg] of fieldErrors) errors[key as Field] = msg;
}

async function onSubmit() {
  clearErrors();
  const result = ChangePasswordFormSchema.safeParse(form);
  if (!result.success) {
    const fieldErrors = z.flattenError(result.error).fieldErrors;
    for (const [key, messages] of Object.entries(fieldErrors)) {
      errors[key as Field] = messages?.[0];
    }
    return;
  }

  // La confirmation reste côté client.
  const request = {
    motDePasseActuel: result.data.motDePasseActuel,
    nouveauMotDePasse: result.data.nouveauMotDePasse,
  };

  saving.value = true;
  try {
    await changePassword(request);
    Object.assign(form, emptyChangePasswordForm());
    toast.success('Mot de passe modifié', {
      description: 'Vos autres sessions ont été déconnectées.',
    });
  } catch (error) {
    applyServerErrors(error);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <form novalidate @submit.prevent="onSubmit">
    <Card>
      <CardHeader>
        <CardTitle>Mot de passe</CardTitle>
        <CardDescription>
          Au moins 12 caractères, avec une majuscule, une minuscule et un chiffre. Vos autres
          sessions seront déconnectées.
        </CardDescription>
      </CardHeader>

      <CardContent class="grid gap-6">
        <div v-for="f in fields" :key="f.field" class="grid gap-2">
          <Label :for="f.field">{{ f.label }}</Label>
          <PasswordInput :id="f.field"
                         v-model="form[f.field]"
                         :autocomplete="f.autocomplete"
                         required
                         :aria-invalid="!!errors[f.field]" />
          <p v-if="errors[f.field]" class="text-destructive text-sm">{{ errors[f.field] }}</p>
        </div>

        <p v-if="formError" class="text-destructive text-sm">{{ formError }}</p>
      </CardContent>

      <CardFooter class="justify-end">
        <Button type="submit" :disabled="saving">
          {{ saving ? 'Modification…' : 'Changer le mot de passe' }}
        </Button>
      </CardFooter>
    </Card>
  </form>
</template>
