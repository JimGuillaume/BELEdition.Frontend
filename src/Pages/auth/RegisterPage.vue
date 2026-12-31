<script setup lang="ts">
import { reactive, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { LoaderCircle } from '@lucide/vue';
import { isAxiosError } from 'axios';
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
import { Separator } from '@/components/ui/separator';
import {
    emptyRegisterForm,
    RegisterFormSchema,
    type RegisterFormValues,
} from '@/schemas/authSchema';
import { useAuth } from '@/composables/useAuth';
import { getFieldErrors, getProblemMessage, isUnexpectedError } from '@/lib/problemDetails';
import { safeRedirect } from '@/lib/safeRedirect';
import PasswordInput from '@/Pages/auth/PasswordInput.vue';

const router = useRouter();
const route = useRoute();
const { register, login } = useAuth();
const eidUrl = import.meta.env.VITE_EID_LOGIN_URL;

type Field = keyof RegisterFormValues;

const form = reactive<RegisterFormValues>(emptyRegisterForm());
const errors = reactive<Partial<Record<Field, string>>>({});
const formError = ref<string | null>(null);
const saving = ref(false);

const nameFields = [
    { field: 'prenom', label: 'Prénom', autocomplete: 'given-name' },
    { field: 'nom', label: 'Nom', autocomplete: 'family-name' },
] as const;

function clearErrors() {
    for (const key of Object.keys(errors) as Field[]) delete errors[key];
    formError.value = null;
}

// 409 : e-mail déjà utilisé -> sous le champ e-mail.
// 400 : erreurs par champ si le backend renvoie un ValidationProblem, sinon message général.
function applyServerErrors(error: unknown) {
    if (isUnexpectedError(error)) return; // déjà signalé par un toast
    const message = getProblemMessage(error) ?? 'Impossible de créer le compte.';

    if (isAxiosError(error) && error.response?.status === 409) {
      errors.email = message;
      return;
    }

    const fieldErrors = Object.entries(getFieldErrors(error)).filter(([key]) => key in form);
    if (fieldErrors.length === 0) {
      formError.value = message;
      return;
    }
    for (const [key, msg] of fieldErrors) errors[key as Field] = msg;
}

async function onSubmit() {
    clearErrors();
    const result = RegisterFormSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors = z.flattenError(result.error).fieldErrors;
      for (const [key, messages] of Object.entries(fieldErrors)) {
        errors[key as Field] = messages?.[0];
      }
      return;
    }

    // La confirmation reste côté client.
    const { nom, prenom, email, motDePasse } = result.data;
    const request = { nom, prenom, email, motDePasse };

    saving.value = true;
    try {
      await register(request);
    } catch (error) {
      applyServerErrors(error);
      saving.value = false;
      return;
    }

    // Compte créé : connexion automatique. En cas d'échec, l'utilisateur se connecte à la main.
    try {
      await login({ email: request.email, motDePasse: request.motDePasse });
      toast.success('Bienvenue ! Votre compte a été créé.');
      await router.push(safeRedirect(route.query.redirect));
    } catch {
      toast.success('Votre compte a été créé. Vous pouvez maintenant vous connecter.');
      await router.push({ name: 'login', query: route.query });
    } finally {
      saving.value = false;
    }
}
</script>

<template>
  <main class="bg-muted/30 flex flex-1 items-center justify-center p-4">
    <Card class="w-full max-w-md">
      <CardHeader>
        <CardTitle class="text-xl">Créer un compte</CardTitle>
        <CardDescription>Renseignez vos informations pour rejoindre Bel Edition.</CardDescription>
      </CardHeader>

      <CardContent class="grid gap-6">
        <form class="grid gap-4" novalidate @submit.prevent="onSubmit">
          <div class="grid gap-4 sm:grid-cols-2">
            <div v-for="name in nameFields" :key="name.field" class="grid content-start gap-2">
              <Label :for="name.field">{{ name.label }}</Label>
              <Input :id="name.field"
                     v-model="form[name.field]"
                     :autocomplete="name.autocomplete"
                     required
                     :aria-invalid="!!errors[name.field]"
                     :aria-describedby="errors[name.field] ? `${name.field}-error` : undefined" />
              <p v-if="errors[name.field]"
                 :id="`${name.field}-error`"
                 class="text-destructive text-sm">
                {{ errors[name.field] }}
              </p>
            </div>
          </div>

          <div class="grid gap-2">
            <Label for="email">Adresse e-mail</Label>
            <Input id="email"
                   v-model="form.email"
                   type="email"
                   autocomplete="email"
                   placeholder="nom@exemple.be"
                   required
                   :aria-invalid="!!errors.email"
                   :aria-describedby="errors.email ? 'email-error' : undefined" />
            <p v-if="errors.email" id="email-error" class="text-destructive text-sm">
              {{ errors.email }}
            </p>
          </div>

          <div class="grid gap-2">
            <Label for="motDePasse">Mot de passe</Label>
            <PasswordInput id="motDePasse"
                           v-model="form.motDePasse"
                           autocomplete="new-password"
                           required
                           :aria-invalid="!!errors.motDePasse"
                           aria-describedby="motDePasse-hint" />
            <p v-if="errors.motDePasse" id="motDePasse-hint" class="text-destructive text-sm">
              {{ errors.motDePasse }}
            </p>
            <p v-else id="motDePasse-hint" class="text-muted-foreground text-sm">
              Au moins 12 caractères, dont une majuscule, une minuscule et un chiffre.
            </p>
          </div>

          <div class="grid gap-2">
            <Label for="confirmation">Confirmer le mot de passe</Label>
            <PasswordInput id="confirmation"
                           v-model="form.confirmation"
                           autocomplete="new-password"
                           required
                           :aria-invalid="!!errors.confirmation"
                           :aria-describedby="errors.confirmation ? 'confirmation-error' : undefined" />
            <p v-if="errors.confirmation" id="confirmation-error" class="text-destructive text-sm">
              {{ errors.confirmation }}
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

        <div class="text-muted-foreground flex items-center gap-3 text-xs">
          <Separator class="flex-1" />
          ou
          <Separator class="flex-1" />
        </div>

        <!-- Même URL que la connexion : sans compte lié à la carte, le backend redirige vers /inscription/eid. -->
        <Button as="a" :href="eidUrl" variant="outline" class="w-full">
          S'inscrire avec e-ID
        </Button>
      </CardContent>

      <CardFooter class="text-muted-foreground justify-center gap-1 text-sm">
        Déjà un compte ?
        <RouterLink :to="{ name: 'login', query: route.query }"
                    class="text-primary font-medium hover:underline">
          Se connecter
        </RouterLink>
      </CardFooter>
    </Card>
  </main>
</template>
