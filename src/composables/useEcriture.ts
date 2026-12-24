import { computed, reactive, ref } from 'vue';
import { useDebounceFn, useEventListener } from '@vueuse/core';
import { toast } from 'vue-sonner';
import type { Scene } from '@/schemas/sceneSchema';
import { useCreateScene } from '@/api/scene/useCreateScene';
import { useDeleteScene } from '@/api/scene/useDeleteScene';
import { useGetScenesByChapitreId } from '@/api/scene/useGetScenesByChapitreId';
import { useUpdateScene } from '@/api/scene/useUpdateScene';
import { brouillonScene } from '@/lib/brouillonScene';
import { PLACEHOLDER_SCENE_STATUS_ID } from '@/lib/placeholderRefs';

export const TITRE_PAR_DEFAUT = 'Scène sans titre';

type SceneModifiable = Pick<Scene, 'titre' | 'contenu' | 'ordre' | 'nbMots'>;

// Identifie la version du serveur. Le backend ajoute un « Z » après une écriture, pas à la lecture.
const versionDe = (s: Scene) => (s.dateModification ?? s.dateCreation).replace(/Z$/, '');

// Scènes d'un chapitre en cours d'écriture : les modifications sont appliquées tout de suite
// en local, puis enregistrées automatiquement, une requête à la fois.
export function useEcriture() {
  const scenes = ref<Scene[]>([]);
  // Incrémenté quand un brouillon remplace le texte affiché : l'éditeur doit être recréé.
  const revision = ref(0);

  // Modifiées depuis leur dernier envoi / en cours d'envoi.
  const modifiees = reactive(new Set<string>());
  const envoyees = reactive(new Set<string>());
  const echec = ref(false);
  let enCours: Promise<boolean> | null = null;

  const etat = computed(() => {
    if (envoyees.size) return 'enregistrement';
    if (echec.value && modifiees.size) return 'erreur';
    return modifiees.size ? 'modifie' : 'enregistre';
  });

  const trouver = (id: string) => scenes.value.find((s) => s.id === id);

  // Pause de 1,5 s dans la frappe, ou 10 s au plus en écrivant sans s'arrêter.
  const planifier = useDebounceFn(() => void enregistrer(), 1500, { maxWait: 10_000 });

  function modifier(id: string, patch: Partial<SceneModifiable>) {
    const scene = trouver(id);
    if (!scene) return;
    Object.assign(scene, patch);
    modifiees.add(id);
    void planifier();
  }

  async function envoyerTout(): Promise<boolean> {
    const echecs = new Set<string>();
    for (;;) {
      const id = [...modifiees].find((m) => !echecs.has(m));
      if (!id) break;
      modifiees.delete(id);
      const scene = trouver(id);
      if (!scene) continue;

      envoyees.add(id);
      try {
        const saved = await useUpdateScene(id, {
          idChapitre: scene.idChapitre,
          idStatut: scene.idStatut,
          titre: scene.titre.trim() || TITRE_PAR_DEFAUT,
          resume: scene.resume,
          contenu: scene.contenu,
          ordre: scene.ordre,
        });
        // Le texte local n'est pas remplacé : il a pu changer pendant l'envoi.
        scene.dateModification = saved.dateModification;
        brouillonScene.clear(id);
      } catch {
        // Erreur déjà signalée par un toast. La scène a pu être supprimée entre-temps.
        if (trouver(id)) {
          modifiees.add(id);
          echecs.add(id);
        }
      } finally {
        envoyees.delete(id);
      }
    }
    echec.value = echecs.size > 0;
    if (echec.value) garderBrouillons();
    return !echec.value;
  }

  // true si tout est enregistré. Les appels simultanés partagent le même envoi.
  function enregistrer(): Promise<boolean> {
    enCours ??= envoyerTout().finally(() => {
      enCours = null;
    });
    return enCours;
  }

  // Copie sur cet appareil ce qui n'est pas encore enregistré ; false si c'est impossible.
  function garderBrouillons(): boolean {
    return [...new Set([...modifiees, ...envoyees])].every((id) => {
      const scene = trouver(id);
      if (!scene) return true;
      const { titre, contenu } = scene;
      return brouillonScene.set(id, { titre, contenu, base: versionDe(scene) });
    });
  }

  function recupererBrouillon(scene: Scene) {
    const brouillon = brouillonScene.get(scene.id);
    if (!brouillon) return;
    const { titre, contenu, base } = brouillon;
    if (titre === scene.titre && contenu === scene.contenu) {
      brouillonScene.clear(scene.id);
      return;
    }
    const restaurer = () => {
      modifier(scene.id, { titre, contenu });
      revision.value++;
    };
    if (base === versionDe(scene)) {
      restaurer();
      toast.info(`Texte non enregistré récupéré dans « ${titre || TITRE_PAR_DEFAUT} »`);
      return;
    }
    // La scène a changé sur le serveur depuis : on laisse l'utilisateur choisir.
    toast.warning(`« ${scene.titre} » a un brouillon non enregistré sur cet appareil`, {
      id: `brouillon-${scene.id}`,
      description: 'La scène a été modifiée depuis. Le restaurer remplacera le texte actuel.',
      duration: Infinity,
      closeButton: true,
      action: { label: 'Restaurer', onClick: restaurer },
    });
  }

  // Rejette si le chapitre est introuvable. `estActuel` ignore une réponse arrivée trop tard.
  async function charger(chapitreId: string, estActuel: () => boolean) {
    const loaded = await useGetScenesByChapitreId(chapitreId);
    if (!estActuel()) return;
    modifiees.clear();
    echec.value = false;
    scenes.value = loaded;
    [...scenes.value].forEach(recupererBrouillon);
  }

  async function creer(chapitreId: string): Promise<Scene> {
    const ordre = Math.max(0, ...scenes.value.map((s) => s.ordre)) + 1;
    const scene = await useCreateScene({
      idChapitre: chapitreId,
      idStatut: PLACEHOLDER_SCENE_STATUS_ID,
      titre: `Scène ${scenes.value.length + 1}`,
      resume: null,
      contenu: '',
      ordre,
    });
    scenes.value.push(scene);
    return scene;
  }

  async function supprimer(id: string) {
    await enCours;
    await useDeleteScene(id);
    scenes.value = scenes.value.filter((s) => s.id !== id);
    modifiees.delete(id);
    brouillonScene.clear(id);
  }

  // Monte (-1) ou descend (+1) une scène, puis renumérote celles dont la position change.
  function deplacer(id: string, delta: -1 | 1) {
    const from = scenes.value.findIndex((s) => s.id === id);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= scenes.value.length) return;
    const next = [...scenes.value];
    next.splice(to, 0, ...next.splice(from, 1));
    scenes.value = next;
    next.forEach((s, i) => {
      if (s.ordre !== i + 1) modifier(s.id, { ordre: i + 1 });
    });
  }

  useEventListener(window, 'online', () => void enregistrer());
  useEventListener(document, 'visibilitychange', () => {
    if (document.visibilityState === 'hidden') void enregistrer();
  });
  // Fermeture de l'onglet : le brouillon suffit ; on ne prévient que s'il n'a pas pu être écrit.
  useEventListener(window, 'beforeunload', (event: BeforeUnloadEvent) => {
    if (!garderBrouillons()) event.preventDefault();
  });

  return {
    scenes,
    revision,
    etat,
    charger,
    modifier,
    enregistrer,
    garderBrouillons,
    creer,
    supprimer,
    deplacer,
  };
}
