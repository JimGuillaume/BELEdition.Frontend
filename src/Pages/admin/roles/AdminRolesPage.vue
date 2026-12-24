<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { toast } from 'vue-sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/composables/useAuth';
import { Roles } from '@/lib/permissions';
import { useGetRolePermissions } from '@/api/admin/useGetRolePermissions';
import { useGetPermissions } from '@/api/admin/useGetPermissions';
import { useUpdateRolePermissions } from '@/api/admin/useUpdateRolePermissions';
import type { PermissionInfo, RolePermissions } from '@/schemas/userSchema';

const { loadMe } = useAuth();

const roles = ref<RolePermissions[]>([]);
const permissions = ref<PermissionInfo[]>([]);
const draft = ref<Record<number, string[]>>({}); // roleId -> codes cochés (non enregistrés)
const status = ref<'loading' | 'ready' | 'error'>('loading');
const saving = ref<number | null>(null);
const mobileRoleId = ref<number | null>(null);

// Même garde-fou que le backend : l'admin garde toujours ces deux permissions.
const VERROUILLEES: Record<string, string[]> = {
  [Roles.Administrateur]: ['ROLE_GERER', 'UTILISATEUR_GERER'],
};
const isLocked = (r: RolePermissions, code: string) => VERROUILLEES[r.libelle]?.includes(code) ?? false;

async function load() {
  status.value = 'loading';
  try {
    [roles.value, permissions.value] = await Promise.all([useGetRolePermissions(), useGetPermissions()]);
    draft.value = Object.fromEntries(roles.value.map((r) => [r.id, [...r.permissions]]));
    mobileRoleId.value ??= roles.value[0]?.id ?? null;
    status.value = 'ready';
  } catch {
    status.value = 'error';
  }
}
onMounted(load);

const has = (r: RolePermissions, code: string) => draft.value[r.id]?.includes(code) ?? false;

function toggle(r: RolePermissions, code: string) {
  if (isLocked(r, code)) return;
  const list = draft.value[r.id] ?? [];
  draft.value[r.id] = list.includes(code) ? list.filter((c) => c !== code) : [...list, code];
}

function isDirty(r: RolePermissions) {
  const a = [...(draft.value[r.id] ?? [])].sort();
  const b = [...r.permissions].sort();
  return a.length !== b.length || a.some((c, i) => c !== b[i]);
}

async function save(r: RolePermissions) {
  saving.value = r.id;
  try {
    const updated = await useUpdateRolePermissions(r.id, draft.value[r.id] ?? []);
    r.permissions = updated.permissions;
    draft.value[r.id] = [...updated.permissions];
    toast.success(`Permissions de « ${r.libelle} » enregistrées`);
    await loadMe(); // met à jour le menu si l'admin a modifié son propre rôle
  } catch {
    // toast déjà affiché par le hook
  } finally {
    saving.value = null;
  }
}

function reset(r: RolePermissions) {
  draft.value[r.id] = [...r.permissions];
}

const mobileRole = computed(() => roles.value.find((r) => r.id === mobileRoleId.value) ?? null);
</script>

<template>
  <div class="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-6">
    <h1 class="text-2xl font-semibold">Rôles et permissions</h1>

    <div v-if="status === 'loading'" class="space-y-2">
      <Skeleton v-for="i in 6" :key="i" class="h-10 w-full" />
    </div>

    <div v-else-if="status === 'error'" class="space-y-2">
      <p class="text-muted-foreground">Le chargement a échoué.</p>
      <Button variant="outline" @click="load">Réessayer</Button>
    </div>

    <template v-else>
      <!-- PC / tablette : matrice -->
      <div class="hidden overflow-x-auto rounded-md border md:block">
        <table class="w-full text-sm">
          <thead class="bg-muted/50">
            <tr>
              <th class="p-3 text-left font-medium">Permission</th>
              <th v-for="r in roles" :key="r.id" class="p-3 text-center font-medium">{{ r.libelle }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in permissions" :key="p.code" class="border-t">
              <td class="p-3">
                <div>{{ p.description ?? p.code }}</div>
                <div class="text-xs text-muted-foreground">{{ p.code }}</div>
              </td>
              <td v-for="r in roles" :key="r.id" class="p-3 text-center">
                <input type="checkbox"
                       class="size-4 accent-primary"
                       :checked="has(r, p.code)"
                       :disabled="isLocked(r, p.code) || saving === r.id"
                       :title="isLocked(r, p.code) ? 'Toujours accordée au rôle Administrateur' : undefined"
                       :aria-label="`${p.description ?? p.code} pour ${r.libelle}`"
                       @change="toggle(r, p.code)" />
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr class="border-t">
              <td></td>
              <td v-for="r in roles" :key="r.id" class="space-y-1 p-3 text-center">
                <Button size="sm" :disabled="!isDirty(r) || saving !== null" @click="save(r)">
                  {{ saving === r.id ? 'Enregistrement…' : 'Enregistrer' }}
                </Button>
                <Button v-if="isDirty(r)" size="sm" variant="ghost" @click="reset(r)">Annuler</Button>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <!-- Smartphone : choix du rôle puis liste -->
      <div class="space-y-4 md:hidden">
        <select v-model.number="mobileRoleId"
                class="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
          <option v-for="r in roles" :key="r.id" :value="r.id">{{ r.libelle }}</option>
        </select>

        <template v-if="mobileRole">
          <label v-for="p in permissions"
                 :key="p.code"
                 class="flex items-start gap-3 rounded-md border p-3">
            <input type="checkbox"
                   class="mt-1 size-4 accent-primary"
                   :checked="has(mobileRole, p.code)"
                   :disabled="isLocked(mobileRole, p.code) || saving === mobileRole.id"
                   @change="toggle(mobileRole, p.code)" />
            <span>
              <span class="block">{{ p.description ?? p.code }}</span>
              <span class="block text-xs text-muted-foreground">{{ p.code }}</span>
            </span>
          </label>

          <div class="flex gap-2">
            <Button class="flex-1" :disabled="!isDirty(mobileRole) || saving !== null" @click="save(mobileRole)">
              {{ saving === mobileRole.id ? 'Enregistrement…' : 'Enregistrer' }}
            </Button>
            <Button v-if="isDirty(mobileRole)" variant="ghost" @click="reset(mobileRole)">Annuler</Button>
          </div>
        </template>
      </div>
    </template>
  </div>
</template>
