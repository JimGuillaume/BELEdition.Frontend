<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { RouterLink, type RouteLocationRaw } from 'vue-router';
import { z } from 'zod';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  ChapitreFormSchema,
  type ChapitreFormData,
  type ChapitreFormValues,
} from '@/schemas/chapitreSchema';
import { getFieldErrors } from '@/lib/problemDetails';

// Formulaire partagé par la création et la modification d'un chapitre.
// Valide côté client, appelle `submit`, puis affiche les erreurs 400 du backend sous chaque champ.
const props = withDefaults(
  defineProps<{
    initial: ChapitreFormValues;
    title: string;
    submitLabel: string;
    submittingLabel: string;
    cancelTo: RouteLocationRaw;
    // Modification : on désactive l'envoi tant que rien n'a changé.
    requireChanges?: boolean;
    // Doit rejeter (throw) en cas d'échec pour que le formulaire reste éditable.
    submit: (data: ChapitreFormData) => Promise<void>;
  }>(),
  { requireChanges: false },
);

type Field = keyof ChapitreFormValues;

const form = reactive<ChapitreFormValues>({ ...props.initial });
const errors = ref<Partial<Record<Field, string>>>({});
const saving = ref(false);

const isDirty = computed(() =>
  (Object.keys(props.initial) as Field[]).some((k) => props.initial[k] !== form[k]),
);

async function onSubmit() {
  errors.value = {};
  const result = ChapitreFormSchema.safeParse(form);
  if (!result.success) {
    const fieldErrors = z.flattenError(result.error).fieldErrors;
    for (const [key, messages] of Object.entries(fieldErrors)) {
      errors.value[key as Field] = messages?.[0];
    }
    return;
  }

  saving.value = true;
  try {
    await props.submit(result.data);
  } catch (error) {
    errors.value = getFieldErrors(error);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <form novalidate @submit.prevent="onSubmit">
    <Card>
      <CardHeader>
        <CardTitle>{{ title }}</CardTitle>
      </CardHeader>

      <CardContent class="grid gap-6">
        <div class="grid gap-6 sm:grid-cols-[1fr_8rem]">
          <div class="grid content-start gap-2">
            <Label for="titre">Titre</Label>
            <Input
              id="titre"
              v-model="form.titre"
              maxlength="255"
              required
              :aria-invalid="!!errors.titre"
              aria-describedby="titre-error"
            />
            <p v-if="errors.titre" id="titre-error" class="text-destructive text-sm">
              {{ errors.titre }}
            </p>
          </div>

          <div class="grid content-start gap-2">
            <Label for="ordre">Position</Label>
            <Input
              id="ordre"
              v-model="form.ordre"
              inputmode="numeric"
              required
              :aria-invalid="!!errors.ordre"
              aria-describedby="ordre-error"
            />
            <p v-if="errors.ordre" id="ordre-error" class="text-destructive text-sm">
              {{ errors.ordre }}
            </p>
          </div>
        </div>

        <div class="grid gap-2">
          <Label for="resume">Résumé</Label>
          <Textarea
            id="resume"
            v-model="form.resume"
            class="min-h-24"
            :aria-invalid="!!errors.resume"
          />
          <p v-if="errors.resume" class="text-destructive text-sm">{{ errors.resume }}</p>
        </div>

        <div class="grid gap-2">
          <Label for="contenu">Contenu</Label>
          <Textarea
            id="contenu"
            v-model="form.contenu"
            class="min-h-96"
            :aria-invalid="!!errors.contenu"
          />
          <p v-if="errors.contenu" class="text-destructive text-sm">{{ errors.contenu }}</p>
        </div>
      </CardContent>

      <CardFooter class="justify-end gap-2">
        <Button variant="outline" as-child>
          <RouterLink :to="cancelTo">Annuler</RouterLink>
        </Button>
        <Button type="submit" :disabled="saving || (requireChanges && !isDirty)">
          {{ saving ? submittingLabel : submitLabel }}
        </Button>
      </CardFooter>
    </Card>
  </form>
</template>
