<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { ArrowLeft, Trash } from '@lucide/vue';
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
  type AdminUser,
  type ProfilFormValues,
} from '@/schemas/userSchema';
import { useAuth } from '@/composables/useAuth';
import { Permissions } from '@/lib/permissions';
import { useGetAdminUser } from '@/api/admin/useGetAdminUser';
import { useAdminUpdateUser } from '@/api/admin/useAdminUpdateUser';
import { useGetUserRoles } from '@/api/admin/useGetUserRoles';
import { useUpdateUserRoles } from '@/api/admin/useUpdateUserRoles';
import { useGetRoles } from '@/api/admin/useGetRoles';
import { getFieldErrors, getProblemMessage, isUnexpectedError } from '@/lib/problemDetails';
import {
  formatDate,
  formatDateTime,
  isLocked,
  userStatus,
} from '@/Pages/admin/utilisateurs/adminUserFormat';
import AdminUserDeleteDialog from '@/Pages/admin/utilisateurs/AdminUserDeleteDialog.vue';

// Fiche utilisateur (back-office) : F-ADM-03 (modifier / supprimer), F-ADM-04 (rôles),
// F-ADM-05 (suspendre / autoriser), F-ADM-06 (paiements, à venir).
const props = defineProps<{ id: string }>();
const router = useRouter();
const { user: currentUser, hasPermission, logout } = useAuth();

const canManageRoles = computed(() => hasPermission(Permissions.RoleGerer));
// Un admin ne se suspend / supprime pas lui-même depuis le back-office (il passe par « Mon profil »).
const isSelf = computed(() => currentUser.value?.id === props.id);

const user = ref<AdminUser | null>(null);
const status = ref<'loading' | 'ready' | 'error'>('loading');
const isDeleted = computed(() => !!user.value?.dateSuppression);

// --- Identité ---
type Field = keyof ProfilFormValues;

const form = reactive<ProfilFormValues>({ prenom: '', nom: '', email: '' });
const errors = reactive<Partial<Record<Field, string>>>({});
const formError = ref<string | null>(null);
const saving = ref(false);

const fields = [
  { field: 'prenom', label: 'Prénom', type: 'text' },
  { field: 'nom', label: 'Nom', type: 'text' },
] as const;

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

// --- Rôles ---
const allRoles = ref<string[]>([]);
const userRoles = ref<string[]>([]);
const selectedRoles = ref<string[]>([]);
const savingRoles = ref(false);
const rolesError = ref<string | null>(null);

const rolesDirty = computed(() => {
  const a = [...userRoles.value].sort();
  const b = [...selectedRoles.value].sort();
  return a.length !== b.length || a.some((r, i) => r !== b[i]);
});

// --- Accès ---
const toggling = ref(false);
const accessError = ref<string | null>(null);

// --- Suppression ---
const deleteOpen = ref(false);

// --- Chargement (watch : passer d'une fiche à l'autre réutilise le composant) ---
async function load(id: string) {
  status.value = 'loading';
  clearErrors();
  rolesError.value = null;
  accessError.value = null;
  try {
    // Sans ROLE_GERER, les appels rôles renverraient 403 : on ne les fait pas.
    const [u, roles, all] = await Promise.all([
      useGetAdminUser(id),
      canManageRoles.value ? useGetUserRoles(id) : Promise.resolve<string[]>([]),
      canManageRoles.value ? useGetRoles() : Promise.resolve<string[]>([]),
    ]);
    user.value = u;
    userRoles.value = roles;
    selectedRoles.value = [...roles];
    allRoles.value = all;
    resetForm();
    status.value = 'ready';
  } catch {
    status.value = 'error';
  }
}

watch(() => props.id, load, { immediate: true });

// --- Actions ---
function applyServerErrors(error: unknown) {
  if (isUnexpectedError(error)) return; // déjà signalé par un toast
  const fieldErrors = Object.entries(getFieldErrors(error)).filter(([key]) => key in form);
  if (fieldErrors.length === 0) {
    formError.value = getProblemMessage(error) ?? "Impossible d'enregistrer l'utilisateur.";
    return;
  }
  for (const [key, msg] of fieldErrors) errors[key as Field] = msg;
}

async function onSubmit() {
  const u = user.value;
  if (!u) return;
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
    // L'état du compte est renvoyé tel quel : seule l'identité change ici.
    user.value = await useAdminUpdateUser(u.id, {
      ...result.data,
      estActif: u.estActif,
      estSuspendu: u.estSuspendu,
    });
    resetForm();
    toast.success('Utilisateur enregistré');
  } catch (error) {
    applyServerErrors(error);
  } finally {
    saving.value = false;
  }
}

async function onSaveRoles() {
  const u = user.value;
  if (!u) return;
  rolesError.value = null;
  if (selectedRoles.value.length === 0) {
    rolesError.value = 'Au moins un rôle est requis.';
    return;
  }

  savingRoles.value = true;
  try {
    const roles = await useUpdateUserRoles(u.id, selectedRoles.value);
    userRoles.value = roles;
    selectedRoles.value = [...roles];

    if (isSelf.value) {
      // Nouveau SecurityStamp : notre propre token vient d'être révoqué.
      toast.success('Rôles enregistrés', { description: 'Reconnectez-vous pour les appliquer.' });
      logout();
      await router.push({ name: 'login' });
      return;
    }
    toast.success('Rôles enregistrés', {
      description: "L'utilisateur devra se reconnecter pour les appliquer.",
    });
  } catch (error) {
    if (!isUnexpectedError(error)) {
      rolesError.value = getProblemMessage(error) ?? "Impossible d'enregistrer les rôles.";
    }
  } finally {
    savingRoles.value = false;
  }
}

// F-ADM-05 : bascule Suspendre / Autoriser. On envoie les données enregistrées (pas le formulaire),
// pour ne pas sauvegarder par accident des modifications d'identité en cours.
async function onToggleSuspension() {
  const u = user.value;
  if (!u) return;

  toggling.value = true;
  accessError.value = null;
  try {
    user.value = await useAdminUpdateUser(u.id, {
      nom: u.nom,
      prenom: u.prenom,
      email: u.email,
      estActif: u.estActif,
      estSuspendu: !u.estSuspendu,
    });
    toast.success(user.value.estSuspendu ? 'Accès suspendu' : 'Accès autorisé');
  } catch (error) {
    if (!isUnexpectedError(error)) {
      accessError.value = getProblemMessage(error) ?? "Impossible de modifier l'accès.";
    }
  } finally {
    toggling.value = false;
  }
}

async function onDeleted() {
  toast.success('Le compte a été supprimé');
  await router.push({ name: 'admin-utilisateurs' });
}
</script>

<template>
  <main class="mx-auto grid w-full max-w-3xl gap-6 p-3 sm:p-4 md:p-6">
    <div class="grid gap-2">
      <Button variant="ghost" size="sm" class="w-fit" as-child>
        <RouterLink :to="{ name: 'admin-utilisateurs' }">
          <ArrowLeft data-icon="inline-start" />
          Utilisateurs
        </RouterLink>
      </Button>
      <h1 class="text-2xl font-semibold">Fiche utilisateur</h1>
    </div>

    <template v-if="status === 'loading'">
      <Skeleton class="h-24 w-full rounded-xl" />
      <Skeleton class="h-72 w-full rounded-xl" />
    </template>

    <p v-else-if="status === 'error'" class="text-muted-foreground">
      La fiche de cet utilisateur n'a pas pu être chargée.
    </p>

    <template v-else-if="user">
      <!-- En-tête -->
      <Card>
        <CardContent class="flex flex-wrap items-center gap-4">
          <div class="bg-primary text-primary-foreground flex size-14 shrink-0 items-center justify-center rounded-full text-lg font-semibold"
               aria-hidden="true">
            {{ `${user.prenom.charAt(0)}${user.nom.charAt(0)}`.toUpperCase() }}
          </div>
          <div class="min-w-0 flex-1">
            <p class="truncate text-lg font-medium">{{ user.prenom }} {{ user.nom }}</p>
            <p class="text-muted-foreground truncate text-sm">{{ user.email }}</p>
            <p class="text-muted-foreground text-xs">
              Inscrit le {{ formatDate(user.dateCreation) }} ·
              {{ user.aMotDePasse ? 'connexion par mot de passe' : 'connexion itsme' }}
            </p>
          </div>
          <span class="rounded-full px-2 py-0.5 text-xs font-medium" :class="userStatus(user).class">
            {{ userStatus(user).label }}
          </span>
        </CardContent>
      </Card>

      <p v-if="isDeleted" class="text-muted-foreground text-sm">
        Ce compte a été supprimé le {{ formatDate(user.dateSuppression) }} : la fiche est en lecture seule.
      </p>

      <!-- Identité (F-ADM-03) -->
      <form novalidate @submit.prevent="onSubmit">
        <Card>
          <CardHeader>
            <CardTitle>Informations personnelles</CardTitle>
          </CardHeader>

          <CardContent class="grid gap-6">
            <div class="grid gap-6 sm:grid-cols-2">
              <div v-for="f in fields" :key="f.field" class="grid content-start gap-2">
                <Label :for="f.field">{{ f.label }}</Label>
                <Input :id="f.field" v-model="form[f.field]" :type="f.type" required
                       :disabled="isDeleted" :aria-invalid="!!errors[f.field]" />
                <p v-if="errors[f.field]" class="text-destructive text-sm">{{ errors[f.field] }}</p>
              </div>
            </div>

            <div class="grid gap-2">
              <Label for="email">Adresse e-mail</Label>
              <Input id="email" v-model="form.email" type="email" required
                     :disabled="isDeleted" :aria-invalid="!!errors.email" />
              <p v-if="errors.email" class="text-destructive text-sm">{{ errors.email }}</p>
            </div>

            <p v-if="formError" class="text-destructive text-sm">{{ formError }}</p>
          </CardContent>

          <CardFooter v-if="!isDeleted" class="justify-end gap-2">
            <Button type="button" variant="outline" :disabled="saving || !isDirty" @click="resetForm">
              Annuler
            </Button>
            <Button type="submit" :disabled="saving || !isDirty">
              {{ saving ? 'Enregistrement…' : 'Enregistrer' }}
            </Button>
          </CardFooter>
        </Card>
      </form>

      <!-- Rôles (F-ADM-04) -->
      <Card v-if="canManageRoles">
        <CardHeader>
          <CardTitle>Rôles</CardTitle>
          <CardDescription>
            Les permissions découlent des rôles. Après modification, l'utilisateur doit se reconnecter.
          </CardDescription>
        </CardHeader>
        <CardContent class="grid gap-3">
          <Label v-for="role in allRoles" :key="role" class="flex items-center gap-2 font-normal">
            <input v-model="selectedRoles" type="checkbox" :value="role" class="accent-primary size-4"
                   :disabled="savingRoles || isDeleted" />
            {{ role }}
          </Label>
          <p v-if="rolesError" class="text-destructive text-sm">{{ rolesError }}</p>
        </CardContent>
        <CardFooter v-if="!isDeleted" class="justify-end gap-2">
          <Button type="button" variant="outline" :disabled="savingRoles || !rolesDirty"
                  @click="selectedRoles = [...userRoles]">
            Annuler
          </Button>
          <Button :disabled="savingRoles || !rolesDirty" @click="onSaveRoles">
            {{ savingRoles ? 'Enregistrement…' : 'Enregistrer les rôles' }}
          </Button>
        </CardFooter>
      </Card>

      <!-- Accès (F-ADM-05) -->
      <Card>
        <CardHeader>
          <CardTitle>Accès</CardTitle>
          <CardDescription>
            {{
              user.estSuspendu
              ? "Ce compte est suspendu : l'utilisateur ne peut plus se connecter."
              : "L'utilisateur peut se connecter."
            }}
          </CardDescription>
        </CardHeader>
        <CardContent class="grid gap-1 text-sm">
          <p>Tentatives de connexion échouées : {{ user.tentativesEchouees }}</p>
          <p v-if="isLocked(user)">Verrouillé jusqu'au {{ formatDateTime(user.verrouilleJusqua) }}</p>
          <p v-if="isSelf" class="text-muted-foreground">Vous ne pouvez pas suspendre votre propre compte.</p>
          <p v-if="accessError" class="text-destructive">{{ accessError }}</p>
        </CardContent>
        <CardFooter v-if="!isDeleted" class="justify-end">
          <Button :variant="user.estSuspendu ? 'default' : 'destructive'"
                  :disabled="toggling || isSelf" @click="onToggleSuspension">
            {{ toggling ? 'Enregistrement…' : user.estSuspendu ? 'Autoriser' : 'Suspendre' }}
          </Button>
        </CardFooter>
      </Card>

      <!-- TODO: Paiements : à brancher quand Abonnement / Paiement existeront -->
      <Card>
        <CardHeader>
          <CardTitle>Paiements et rappels</CardTitle>
          <CardDescription>L'historique des paiements sera disponible prochainement.</CardDescription>
        </CardHeader>
      </Card>

      <!-- Suppression -->
      <Card v-if="!isDeleted && !isSelf" class="border-destructive/40">
        <CardHeader>
          <CardTitle class="text-destructive">Supprimer le compte</CardTitle>
          <CardDescription>
            Les données personnelles seront anonymisées. Cette action est irréversible.
          </CardDescription>
        </CardHeader>
        <CardFooter class="justify-end">
          <Button variant="destructive" @click="deleteOpen = true">
            <Trash data-icon="inline-start" />
            Supprimer le compte
          </Button>
        </CardFooter>
      </Card>

      <AdminUserDeleteDialog v-model:open="deleteOpen" :user-id="user.id" :email="user.email"
                             :full-name="`${user.prenom} ${user.nom}`" @deleted="onDeleted" />
    </template>
  </main>
</template>
