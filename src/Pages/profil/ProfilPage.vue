<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Trash } from '@lucide/vue';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ProfilFormSchema,
  userToForm,
  type ProfilFormValues,
  type User,
} from '@/schemas/userSchema';
import { useAuth } from '@/composables/useAuth';
import { useGetUserById } from '@/api/user/useGetUserById';
import { useUpdateUser } from '@/api/user/useUpdateUser';
import { getFieldErrors, getProblemMessage, isUnexpectedError } from '@/lib/problemDetails';
import ProfilDeleteDialog from '@/Pages/profil/ProfilDeleteDialog.vue';
import ProfilPasswordCard from '@/Pages/profil/ProfilPasswordCard.vue';

// F-USR-05 (gérer son profil) et F-USR-06 (supprimer son compte).
const router = useRouter();
const { user: currentUser, logout } = useAuth();

type Field = keyof ProfilFormValues;

const user = ref<User | null>(null);
const status = ref<'loading' | 'ready' | 'error'>('loading');

const form = reactive<ProfilFormValues>({ prenom: '', nom: '', email: '' });
const errors = reactive<Partial<Record<Field, string>>>({});
const formError = ref<string | null>(null);
const saving = ref(false);
const deleteOpen = ref(false);

const fields = [
  { field: 'prenom', label: 'Prénom', type: 'text', autocomplete: 'given-name' },
  { field: 'nom', label: 'Nom', type: 'text', autocomplete: 'family-name' },
] as const;

const initials = computed(() =>
  user.value ? `${user.value.prenom.charAt(0)}${user.value.nom.charAt(0)}`.toUpperCase() : '',
);

const memberSince = computed(() => {
  if (!user.value) return '';
  const date = new Date(user.value.dateCreation);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('fr-BE', { day: 'numeric', month: 'long', year: 'numeric' });
});

const isDirty = computed(() => {
  if (!user.value) return false;
  const initial = userToForm(user.value);
  return (Object.keys(initial) as Field[]).some((k) => initial[k] !== form[k]);
});

function resetForm() {
  if (user.value) Object.assign(form, userToForm(user.value));
  clearErrors();
}

function clearErrors() {
  for (const key of Object.keys(errors) as Field[]) delete errors[key];
  formError.value = null;
}

onMounted(async () => {
  // Le routeur garantit qu'un utilisateur est connecté (requiresAuth).
  const id = currentUser.value?.id;
  if (!id) {
    status.value = 'error';
    return;
  }
  try {
    user.value = await useGetUserById(id);
    resetForm();
    status.value = 'ready';
  } catch {
    status.value = 'error';
  }
});

// 400 : erreurs par champ si le backend renvoie un ValidationProblem, sinon message général.
function applyServerErrors(error: unknown) {
  if (isUnexpectedError(error)) return; // déjà signalé par un toast
  const fieldErrors = Object.entries(getFieldErrors(error)).filter(([key]) => key in form);
  if (fieldErrors.length === 0) {
    formError.value = getProblemMessage(error) ?? "Impossible d'enregistrer le profil.";
    return;
  }
  for (const [key, msg] of fieldErrors) errors[key as Field] = msg;
}

async function onSubmit() {
  if (!user.value) return;
  clearErrors();
  const result = ProfilFormSchema.safeParse(form);
  if (!result.success) {
    const fieldErrors = z.flattenError(result.error).fieldErrors;
    for (const [key, messages] of Object.entries(fieldErrors)) {
      errors[key as Field] = messages?.[0];
    }
    return;
  }

  saving.value = true;
  try {
    user.value = await useUpdateUser(user.value.id, result.data);
    resetForm();
    toast.success('Profil enregistré');
  } catch (error) {
    applyServerErrors(error);
  } finally {
    saving.value = false;
  }
}

async function onDeleted() {
  logout();
  toast.success('Votre compte a été supprimé');
  await router.push({ name: 'login' });
}
</script>

<template>
  <main class="mx-auto grid w-full max-w-3xl gap-6 p-3 sm:p-4 md:p-6">
    <div>
      <h1 class="text-2xl font-semibold">Mon profil</h1>
      <p class="text-muted-foreground text-sm">Gérez vos informations personnelles.</p>
    </div>

    <template v-if="status === 'loading'">
      <Skeleton class="h-24 w-full rounded-xl" />
      <Skeleton class="h-72 w-full rounded-xl" />
    </template>

    <p v-else-if="status === 'error'" class="text-muted-foreground">
      Votre profil n'a pas pu être chargé.
    </p>

    <template v-else-if="user">
      <!-- En-tête : identité -->
      <Card>
        <CardContent class="flex items-center gap-4">
          <div class="bg-primary text-primary-foreground flex size-14 shrink-0 items-center justify-center rounded-full text-lg font-semibold"
               aria-hidden="true">
            {{ initials }}
          </div>
          <div class="min-w-0">
            <p class="truncate text-lg font-medium">{{ user.prenom }} {{ user.nom }}</p>
            <p class="text-muted-foreground truncate text-sm">{{ user.email }}</p>
            <p v-if="memberSince" class="text-muted-foreground text-xs">
              Membre depuis le {{ memberSince }}
            </p>
          </div>
        </CardContent>
      </Card>

      <!-- Informations personnelles -->
      <form novalidate @submit.prevent="onSubmit">
        <Card>
          <CardHeader>
            <CardTitle>Informations personnelles</CardTitle>
            <CardDescription>Ces informations sont utilisées pour votre compte.</CardDescription>
          </CardHeader>

          <CardContent class="grid gap-6">
            <div class="grid gap-6 sm:grid-cols-2">
              <div v-for="f in fields" :key="f.field" class="grid content-start gap-2">
                <Label :for="f.field">{{ f.label }}</Label>
                <Input :id="f.field"
                       v-model="form[f.field]"
                       :type="f.type"
                       :autocomplete="f.autocomplete"
                       required
                       :aria-invalid="!!errors[f.field]" />
                <p v-if="errors[f.field]" class="text-destructive text-sm">
                  {{ errors[f.field] }}
                </p>
              </div>
            </div>

            <div class="grid gap-2">
              <Label for="email">Adresse e-mail</Label>
              <Input id="email"
                     v-model="form.email"
                     type="email"
                     autocomplete="email"
                     required
                     :aria-invalid="!!errors.email" />
              <p v-if="errors.email" class="text-destructive text-sm">{{ errors.email }}</p>
            </div>

            <p v-if="formError" class="text-destructive text-sm">{{ formError }}</p>
          </CardContent>

          <CardFooter class="justify-end gap-2">
            <Button type="button"
                    variant="outline"
                    :disabled="saving || !isDirty"
                    @click="resetForm">
              Annuler
            </Button>
            <Button type="submit" :disabled="saving || !isDirty">
              {{ saving ? 'Enregistrement…' : 'Enregistrer' }}
            </Button>
          </CardFooter>
        </Card>
      </form>

      <!-- Mot de passe (comptes itsme : rien à changer) -->
      <ProfilPasswordCard v-if="user.aMotDePasse" />
      <Card v-else>
        <CardHeader>
          <CardTitle>Mot de passe</CardTitle>
          <CardDescription>
            Votre compte se connecte avec itsme : il n'a pas de mot de passe.
          </CardDescription>
        </CardHeader>
      </Card>

      <!-- Zone de danger -->
      <Card class="border-destructive/40">
        <CardHeader>
          <CardTitle class="text-destructive">Supprimer le compte</CardTitle>
          <CardDescription>
            Vos données personnelles seront anonymisées. Cette action est irréversible.
          </CardDescription>
        </CardHeader>
        <CardFooter class="justify-end">
          <Button variant="destructive" @click="deleteOpen = true">
            <Trash data-icon="inline-start" />
            Supprimer mon compte
          </Button>
        </CardFooter>
      </Card>

      <ProfilDeleteDialog v-model:open="deleteOpen"
                          :user-id="user.id"
                          :email="user.email"
                          @deleted="onDeleted" />
    </template>
  </main>
</template>
