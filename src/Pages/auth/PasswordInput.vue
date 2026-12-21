<script setup lang="ts">
import { ref } from 'vue';
import { Eye, EyeOff } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

// Champ mot de passe avec bouton afficher / masquer.
// Les attributs (id, autocomplete, aria-*) sont transmis au <input>, pas au conteneur.
defineOptions({ inheritAttrs: false });

const model = defineModel<string>({ required: true });
const visible = ref(false);
</script>

<template>
  <div class="relative">
    <!-- [&::-ms-reveal]:hidden : masque le bouton natif d'Edge, on fournit le nôtre. -->
    <Input v-bind="$attrs"
           v-model="model"
           :type="visible ? 'text' : 'password'"
           class="pr-10 [&::-ms-reveal]:hidden" />
    <Button type="button"
            variant="ghost"
            size="icon-sm"
            class="text-muted-foreground absolute top-1/2 right-0.5 -translate-y-1/2"
            :aria-label="visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
            :aria-pressed="visible"
            @mousedown.prevent
            @click="visible = !visible">
      <EyeOff v-if="visible" />
      <Eye v-else />
    </Button>
  </div>
</template>
