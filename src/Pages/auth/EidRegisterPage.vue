<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { isAxiosError } from 'axios';
import { LoaderCircle } from '@lucide/vue';
import { toast } from 'vue-sonner';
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
import { useGetIdentiteEid } from '@/api/auth/useGetIdentiteEid';
import { useAuth } from '@/composables/useAuth';
import { getFieldErrors, getProblemMessage, isUnexpectedError } from '@/lib/problemDetails';
import { RegisterEidFormSchema, type IdentiteEid } from '@/schemas/authSchema';

// Dernière étape de l'inscription e-ID : la carte donne le nom et le prénom, il manque l'e-mail.
const route = useRoute();
const router = useRouter();
const { registerWithEid } = useAuth();
const eidUrl = import.meta.env.VITE_EID_LOGIN_URL;

const code = typeof route.query.code === 'string' ? route.query.code : '';

const identite = ref<IdentiteEid | null>(null);
// Inscription impossible avec ce code : il faut représenter la carte.
const blocage = ref<string | null>(null);

const email = ref('');
const emailError = ref<string | null>(null);
const formError = ref<string | null>(null);
const saving = ref(false);

const estStatut = (error: unknown, statut: number) =>
  isAxiosError(error) && error.response?.status === statut;

onMounted(async () => {
  if (!code) {
    blocage.value = 'Présentez votre carte e-ID pour vous inscrire.';
    return;
  }
  try {
    identite.value = await useGetIdentiteEid(code);
  } catch (error) {
    blocage.value = estStatut(error, 404)
      ? getProblemMessage(error)
      : 'Le serveur ne répond pas. Veuillez réessayer plus tard.';
  }
});

function applyServerErrors(error: unknown) {
  if (isUnexpectedError(error)) return; // déjà signalé par un toast
  const message = getProblemMessage(error) ?? 'Impossible de créer le compte.';

  if (estStatut(error, 404)) blocage.value = message;
  else if (estStatut(error, 409)) emailError.value = message;
  else {
    emailError.value = getFieldErrors(error).email ?? null;
    if (!emailError.value) formError.value = message;
  }
}

async function onSubmit() {
  emailError.value = null;
  formError.value = null;

  const result = RegisterEidFormSchema.safeParse({ email: email.value });
  if (!result.success) {
    emailError.value = result.error.issues[0]?.message ?? null;
    return;
  }

  saving.value = true;
  try {
    await registerWithEid({ code, email: result.data.email });
    toast.success('Bienvenue ! Votre compte a été créé.');
    await router.replace({ name: 'accueil' });
  } catch (error) {
    applyServerErrors(error);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <main class="bg-muted/30 flex flex-1 items-center justify-center p-4">
    <Card class="w-full max-w-md">
      <CardHeader>
        <CardTitle class="text-xl">Créer un compte avec e-ID</CardTitle>
        <CardDescription v-if="!blocage">
          Aucun compte n'est encore lié à votre carte. Indiquez votre adresse e-mail pour terminer.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div v-if="blocage" class="grid gap-4">
          <p role="alert" class="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm">
            {{ blocage }}
          </p>
          <Button as="a" :href="eidUrl" class="w-full">Présenter ma carte e-ID</Button>
        </div>

        <div v-else-if="!identite" class="grid gap-4">
          <Skeleton class="h-14 rounded-lg" />
          <Skeleton class="h-14 rounded-lg" />
        </div>

        <form v-else class="grid gap-4" novalidate @submit.prevent="onSubmit">
          <dl class="bg-muted/50 grid gap-3 rounded-lg px-3 py-2 text-sm sm:grid-cols-2">
            <div>
              <dt class="text-muted-foreground">Prénom</dt>
              <dd class="font-medium wrap-anywhere">{{ identite.prenom }}</dd>
            </div>
            <div>
              <dt class="text-muted-foreground">Nom</dt>
              <dd class="font-medium wrap-anywhere">{{ identite.nom }}</dd>
            </div>
          </dl>

          <div class="grid gap-2">
            <Label for="email">Adresse e-mail</Label>
            <Input id="email"
                   v-model="email"
                   type="email"
                   autocomplete="email"
                   placeholder="nom@exemple.be"
                   required
                   :aria-invalid="!!emailError"
                   :aria-describedby="emailError ? 'email-error' : undefined" />
            <p v-if="emailError" id="email-error" class="text-destructive text-sm">
              {{ emailError }}
            </p>
          </div>

          <p v-if="formError"
             role="alert"
             class="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm">
            {{ formError }}
          </p>

          <Button type="submit" class="w-full" :disabled="saving">
            <LoaderCircle v-if="saving" class="animate-spin" data-icon="inline-start" />
            {{ saving ? 'Création du compte…' : 'Créer mon compte' }}
          </Button>
        </form>
      </CardContent>

      <CardFooter class="text-muted-foreground justify-center gap-1 text-sm">
        Déjà un compte ?
        <RouterLink :to="{ name: 'login' }" class="text-primary font-medium hover:underline">
          Se connecter
        </RouterLink>
      </CardFooter>
    </Card>
  </main>
</template>
