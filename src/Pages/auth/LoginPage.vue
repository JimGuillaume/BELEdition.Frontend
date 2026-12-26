<script setup lang="ts">
import { reactive, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { LoaderCircle } from '@lucide/vue';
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
import { emptyLoginForm, LoginFormSchema, type LoginFormValues } from '@/schemas/authSchema';
import { useAuth } from '@/composables/useAuth';
import { getProblemMessage, isUnexpectedError } from '@/lib/problemDetails';
import { safeRedirect } from '@/lib/safeRedirect';
import PasswordInput from '@/Pages/auth/PasswordInput.vue';

const router = useRouter();
const route = useRoute();
const { login } = useAuth();
const eidUrl = import.meta.env.VITE_EID_LOGIN_URL;

type Field = keyof LoginFormValues;

const form = reactive<LoginFormValues>(emptyLoginForm());
const errors = reactive<Partial<Record<Field, string>>>({});
const formError = ref<string | null>(null);
const saving = ref(false);

function clearErrors() {
    for (const key of Object.keys(errors) as Field[]) delete errors[key];
    formError.value = null;
}

async function onSubmit() {
    clearErrors();
    const result = LoginFormSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors = z.flattenError(result.error).fieldErrors;
      for (const [key, messages] of Object.entries(fieldErrors)) {
        errors[key as Field] = messages?.[0];
      }
      return;
    }

    saving.value = true;
    try {
      await login(result.data);
      await router.push(safeRedirect(route.query.redirect));
    } catch (error) {
      // 401 identifiants incorrects, 403 compte suspendu, 423 compte verrouillé :
      // le backend fournit le message. Les autres erreurs sont déjà signalées par un toast.
      if (!isUnexpectedError(error)) {
        formError.value = getProblemMessage(error) ?? 'Connexion impossible.';
      }
    } finally {
      saving.value = false;
    }
}
</script>

<template>
  <main class="bg-muted/30 flex flex-1 items-center justify-center p-4">
    <Card class="w-full max-w-sm">
      <CardHeader>
        <CardTitle class="text-xl">Connexion</CardTitle>
        <CardDescription>Heureux de vous revoir. Connectez-vous pour continuer.</CardDescription>
      </CardHeader>

      <CardContent class="grid gap-6">
        <form class="grid gap-4" novalidate @submit.prevent="onSubmit">
          <div class="grid gap-2">
            <Label for="email">Adresse e-mail</Label>
            <Input id="email"
                   v-model="form.email"
                   type="email"
                   autocomplete="email"
                   placeholder="nom@exemple.be"
                   required
                   :aria-invalid="!!errors.email || !!formError"
                   :aria-describedby="errors.email ? 'email-error' : undefined" />
            <p v-if="errors.email" id="email-error" class="text-destructive text-sm">
              {{ errors.email }}
            </p>
          </div>

          <div class="grid gap-2">
            <Label for="motDePasse">Mot de passe</Label>
            <PasswordInput id="motDePasse"
                           v-model="form.motDePasse"
                           autocomplete="current-password"
                           required
                           :aria-invalid="!!errors.motDePasse || !!formError"
                           :aria-describedby="errors.motDePasse ? 'motDePasse-error' : undefined" />
            <p v-if="errors.motDePasse" id="motDePasse-error" class="text-destructive text-sm">
              {{ errors.motDePasse }}
            </p>
          </div>

          <p v-if="formError"
             role="alert"
             class="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm">
            {{ formError }}
          </p>

          <Button type="submit" class="w-full" :disabled="saving">
            <LoaderCircle v-if="saving" class="animate-spin" data-icon="inline-start" />
            {{ saving ? 'Connexion…' : 'Se connecter' }}
          </Button>
        </form>

        <div class="text-muted-foreground flex items-center gap-3 text-xs">
          <Separator class="flex-1" />
          ou
          <Separator class="flex-1" />
        </div>

        <!-- TODO : rediriger vers l'URL d'autorisation itsme, puis une route de retour
           (ex. /connexion/itsme?code=…) qui appelle POST api/auth/itsme. -->
        <Button as="a" :href="eidUrl" variant="outline" class="w-full">
          Se connecter avec e-ID
        </Button>
      </CardContent>

      <CardFooter class="text-muted-foreground justify-center gap-1 text-sm">
        Pas encore de compte ?
        <RouterLink :to="{ name: 'register', query: route.query }"
                    class="text-primary font-medium hover:underline">
          Créer un compte
        </RouterLink>
      </CardFooter>
    </Card>
  </main>
</template>
