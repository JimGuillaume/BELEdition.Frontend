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
  FicheFormSchema,
  type FicheCreateRequest,
  type FicheFormValues,
  type TypeFiche,
} from '@/schemas/encyclopedieSchema';
import { ORDRE_TYPES, TYPES_FICHE } from '@/lib/encyclopedie';
import { getFieldErrors } from '@/lib/problemDetails';
import { useEncyclopedie } from '@/composables/useEncyclopedie';

// Formulaire partagé par la création et la modification d'une fiche.
// Les champs affichés dépendent du type (TYPES_FICHE).
const props = defineProps<{
  initial: FicheFormValues;
  initialType: TypeFiche;
  title: string;
  description?: string;
  submitLabel: string;
  cancelTo: RouteLocationRaw;
  // Modification : le type est figé, et l'envoi désactivé tant que rien n'a changé.
  edition?: boolean;
  // Doit rejeter (throw) en cas d'échec pour que le formulaire reste éditable.
  submit: (data: FicheCreateRequest) => Promise<void>;
}>();

type Field = keyof FicheFormValues;

const type = ref<TypeFiche>(props.initialType);
const form = reactive<FicheFormValues>({ ...props.initial });
const errors = ref<Partial<Record<Field, string>>>({});
const saving = ref(false);

const { univers, status, fetchEncyclopedie } = useEncyclopedie();
onMounted(fetchEncyclopedie);

const optionsUnivers = computed(() => univers.value.map((u) => ({ id: u.id, label: u.nom })));
const attributs = computed(() => TYPES_FICHE[type.value].attributs);

// Trie les ids : cocher puis décocher un univers ne compte pas comme un changement.
const empreinte = (v: FicheFormValues) =>
  JSON.stringify({ ...v, idsUnivers: [...v.idsUnivers].sort() });
const isDirty = computed(() => empreinte(form) !== empreinte(props.initial));

// Un champ rempli avant un changement de type n'est plus visible : on ne l'envoie pas,
// le backend refuse les attributs d'un autre type.
function sansAutresTypes(): FicheFormValues {
  const valeurs = { ...form };
  const permis = attributs.value.map((a) => a.champ);
  for (const { champ } of ORDRE_TYPES.flatMap((t) => TYPES_FICHE[t].attributs)) {
    if (!permis.includes(champ)) valeurs[champ] = '';
  }
  return valeurs;
}

async function onSubmit() {
  errors.value = {};
  const result = FicheFormSchema.safeParse(sansAutresTypes());
  if (!result.success) {
    for (const [key, messages] of Object.entries(z.flattenError(result.error).fieldErrors)) {
      errors.value[key as Field] = messages?.[0];
    }
    return;
  }

  saving.value = true;
  try {
    await props.submit({ ...result.data, typeFiche: type.value });
  } catch (error) {
    errors.value = getFieldErrors(error);
    // Univers supprimé entre-temps : on le retire de la sélection, où il ne serait plus visible.
    if (errors.value.idsUnivers) {
      await fetchEncyclopedie();
      form.idsUnivers = form.idsUnivers.filter((id) => univers.value.some((x) => x.id === id));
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
        <fieldset v-if="!edition" class="grid gap-2">
          <legend class="mb-2 text-sm font-medium">Type</legend>
          <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <label v-for="t in ORDRE_TYPES"
                   :key="t"
                   class="hover:bg-muted has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-ring/50 flex cursor-pointer flex-col items-center gap-2 rounded-lg border p-3 text-sm transition-colors has-focus-visible:ring-3">
              <input v-model="type" type="radio" name="typeFiche" :value="t" class="sr-only" />
              <component :is="TYPES_FICHE[t].icone"
                         class="text-primary size-5"
                         aria-hidden="true" />
              {{ TYPES_FICHE[t].label }}
            </label>
          </div>
        </fieldset>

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

        <div v-for="{ champ, label } in attributs" :key="champ" class="grid gap-2">
          <Label :for="champ">{{ label }}</Label>
          <Textarea :id="champ"
                    v-model="form[champ]"
                    maxlength="1000"
                    :aria-invalid="!!errors[champ]" />
          <p v-if="errors[champ]" class="text-destructive text-sm">{{ errors[champ] }}</p>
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
          <Label for="idsUnivers">Univers associés</Label>
          <ListeACocher id="idsUnivers"
                        v-model="form.idsUnivers"
                        :options="optionsUnivers"
                        :loading="status === 'loading'"
                        placeholder="Choisir des univers"
                        vide="Aucun univers pour le moment." />
          <p v-if="errors.idsUnivers" class="text-destructive text-sm">{{ errors.idsUnivers }}</p>
        </div>
      </CardContent>

      <CardFooter class="justify-end gap-2">
        <Button variant="outline" as-child>
          <RouterLink :to="cancelTo">Annuler</RouterLink>
        </Button>
        <Button type="submit" :disabled="saving || (edition && !isDirty)">
          {{ saving ? 'Enregistrement…' : submitLabel }}
        </Button>
      </CardFooter>
    </Card>
  </form>
</template>
