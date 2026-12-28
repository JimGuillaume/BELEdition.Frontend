<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { RouterLink, type RouteLocationRaw } from 'vue-router';
import { z } from 'zod';
import ListeACocher from '@/components/ListeACocher.vue';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  UniversFormSchema,
  type UniversFormValues,
  type UniversRequest,
} from '@/schemas/encyclopedieSchema';
import { TYPES_FICHE } from '@/lib/encyclopedie';
import { getFieldErrors } from '@/lib/problemDetails';
import { useEncyclopedie } from '@/composables/useEncyclopedie';

// Formulaire partagé par la création et la modification d'un univers.
const props = defineProps<{
  initial: UniversFormValues;
  title: string;
  description?: string;
  submitLabel: string;
  cancelTo: RouteLocationRaw;
  // Modification : on désactive l'envoi tant que rien n'a changé.
  requireChanges?: boolean;
  // Doit rejeter (throw) en cas d'échec pour que le formulaire reste éditable.
  submit: (data: UniversRequest) => Promise<void>;
}>();

type Field = keyof UniversFormValues;

const form = reactive<UniversFormValues>({ ...props.initial });
const errors = ref<Partial<Record<Field, string>>>({});
const saving = ref(false);

const { fiches, status, fetchEncyclopedie } = useEncyclopedie();
onMounted(fetchEncyclopedie);

const optionsFiches = computed(() =>
  fiches.value.map((f) => ({
    id: f.id,
    label: f.nom,
    detail: TYPES_FICHE[f.typeFiche].label,
  })),
);

// Trie les ids : cocher puis décocher une fiche ne compte pas comme un changement.
const empreinte = (v: UniversFormValues) =>
  JSON.stringify({ ...v, idsFiches: [...v.idsFiches].sort() });
const isDirty = computed(() => empreinte(form) !== empreinte(props.initial));

async function onSubmit() {
  errors.value = {};
  const result = UniversFormSchema.safeParse(form);
  if (!result.success) {
    for (const [key, messages] of Object.entries(z.flattenError(result.error).fieldErrors)) {
      errors.value[key as Field] = messages?.[0];
    }
    return;
  }

  saving.value = true;
  try {
    await props.submit(result.data);
  } catch (error) {
    errors.value = getFieldErrors(error);
    // Fiche supprimée entre-temps : on la retire de la sélection, où elle ne serait plus visible.
    if (errors.value.idsFiches) {
      await fetchEncyclopedie();
      form.idsFiches = form.idsFiches.filter((id) => fiches.value.some((x) => x.id === id));
    }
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
        <CardDescription v-if="description">{{ description }}</CardDescription>
      </CardHeader>

      <CardContent class="grid gap-6">
        <div class="grid gap-2">
          <Label for="nom">Nom</Label>
          <Input id="nom"
                 v-model="form.nom"
                 maxlength="255"
                 required
                 :aria-invalid="!!errors.nom"
                 aria-describedby="nom-error" />
          <p v-if="errors.nom" id="nom-error" class="text-destructive text-sm">{{ errors.nom }}</p>
        </div>

        <div class="grid gap-2">
          <Label for="descriptionSuccincte">Description succincte</Label>
          <Textarea id="descriptionSuccincte"
                    v-model="form.descriptionSuccincte"
                    maxlength="500"
                    :aria-invalid="!!errors.descriptionSuccincte" />
          <p v-if="errors.descriptionSuccincte" class="text-destructive text-sm">
            {{ errors.descriptionSuccincte }}
          </p>
        </div>

        <div class="grid gap-2">
          <Label for="descriptionDetaillee">Description détaillée</Label>
          <Textarea id="descriptionDetaillee"
                    v-model="form.descriptionDetaillee"
                    class="min-h-40"
                    :aria-invalid="!!errors.descriptionDetaillee" />
          <p v-if="errors.descriptionDetaillee" class="text-destructive text-sm">
            {{ errors.descriptionDetaillee }}
          </p>
        </div>

        <div class="grid gap-2">
          <Label for="idsFiches">Fiches associées</Label>
          <ListeACocher id="idsFiches"
                        v-model="form.idsFiches"
                        :options="optionsFiches"
                        :loading="status === 'loading'"
                        placeholder="Choisir des fiches"
                        vide="Aucune fiche pour le moment. Vous pourrez en ajouter depuis la page de l'univers." />
          <p v-if="errors.idsFiches" class="text-destructive text-sm">{{ errors.idsFiches }}</p>
        </div>
      </CardContent>

      <CardFooter class="justify-end gap-2">
        <Button variant="outline" as-child>
          <RouterLink :to="cancelTo">Annuler</RouterLink>
        </Button>
        <Button type="submit" :disabled="saving || (requireChanges && !isDirty)">
          {{ saving ? 'Enregistrement…' : submitLabel }}
        </Button>
      </CardFooter>
    </Card>
  </form>
</template>
