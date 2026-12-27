<script setup lang="ts">
import { computed } from 'vue';
import { EditorContent, useEditor } from '@tiptap/vue-3';
import StarterKit from '@tiptap/starter-kit';
import { Placeholder } from '@tiptap/extensions';
import Typography from '@tiptap/extension-typography';
import { Bold, Italic, List, Minus, Quote, Redo2, Underline, Undo2 } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { compterMots } from '@/lib/mots';

// À utiliser avec une :key par scène : chaque scène a son propre historique d'annulation.
const props = defineProps<{ contenu: string }>();
const emit = defineEmits<{ update: [value: { contenu: string; nbMots: number }] }>();

const editor = useEditor({
  content: props.contenu,
  extensions: [
    StarterKit.configure({ link: { openOnClick: false } }),
    Placeholder.configure({ placeholder: 'Il était une fois…' }),
    // Typographie française pendant la frappe : « guillemets », tiret de dialogue (--), … et ’
    Typography.configure({
      openDoubleQuote: '«\u00a0',
      closeDoubleQuote: '\u00a0»',
      openSingleQuote: false,
      leftArrow: false,
      rightArrow: false,
      copyright: false,
      trademark: false,
      servicemark: false,
      registeredTrademark: false,
      oneHalf: false,
      oneQuarter: false,
      threeQuarters: false,
      plusMinus: false,
      notEqual: false,
      laquo: false,
      raquo: false,
      multiplication: false,
      superscriptTwo: false,
      superscriptThree: false,
    }),
  ],
  editorProps: {
    attributes: {
      class: 'min-h-[55vh] pb-24 outline-none',
      role: 'textbox',
      'aria-multiline': 'true',
      'aria-label': 'Texte de la scène',
      lang: 'fr',
      spellcheck: 'true',
    },
    handleDOMEvents: {
      // Ctrl+B met en gras ici ; sans ça, il ouvrirait ou fermerait aussi la sidebar.
      keydown: (_view, event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
          event.stopPropagation();
        }
        return false;
      },
    },
  },
  onUpdate: ({ editor }) =>
    emit('update', {
      contenu: editor.isEmpty ? '' : editor.getHTML(),
      nbMots: compterMots(editor.getText({ blockSeparator: ' ' })),
    }),
});

const groupes = computed(() => {
  const e = editor.value;
  if (!e) return [];
  const chain = () => e.chain().focus();
  return [
    [
      {
        label: 'Gras (Ctrl+B)',
        icon: Bold,
        active: e.isActive('bold'),
        run: () => chain().toggleBold().run(),
      },
      {
        label: 'Italique (Ctrl+I)',
        icon: Italic,
        active: e.isActive('italic'),
        run: () => chain().toggleItalic().run(),
      },
      {
        label: 'Souligné (Ctrl+U)',
        icon: Underline,
        active: e.isActive('underline'),
        run: () => chain().toggleUnderline().run(),
      },
    ],
    [
      {
        label: 'Citation',
        icon: Quote,
        active: e.isActive('blockquote'),
        run: () => chain().toggleBlockquote().run(),
      },
      {
        label: 'Liste à puces',
        icon: List,
        active: e.isActive('bulletList'),
        run: () => chain().toggleBulletList().run(),
      },
      {
        label: 'Ligne de séparation',
        icon: Minus,
        run: () => chain().setHorizontalRule().run(),
      },
    ],
    [
      {
        label: 'Annuler (Ctrl+Z)',
        icon: Undo2,
        disabled: !e.can().undo(),
        run: () => chain().undo().run(),
      },
      {
        label: 'Rétablir (Ctrl+Y)',
        icon: Redo2,
        disabled: !e.can().redo(),
        run: () => chain().redo().run(),
      },
    ],
  ];
});

function focus() {
  editor.value?.commands.focus('end');
  // Tiptap attend l'image suivante pour prendre le focus : les premières lettres tapées
  // très vite iraient sinon dans le champ précédent.
  editor.value?.view.focus();
}

defineExpose({ focus });
</script>

<template>
  <div>
    <div
      role="group"
      aria-label="Mise en forme"
      class="bg-background/95 sticky top-(--header-height) z-10 mb-6 flex flex-wrap items-center gap-1 border-b py-2 backdrop-blur"
    >
      <template v-for="(groupe, index) in groupes" :key="index">
        <Separator v-if="index > 0" orientation="vertical" class="mx-1 h-5! self-center!" />
        <!-- mousedown.prevent : le curseur reste dans le texte. -->
        <Button
          v-for="action in groupe"
          :key="action.label"
          :variant="'active' in action && action.active ? 'secondary' : 'ghost'"
          size="icon-sm"
          :aria-label="action.label"
          :title="action.label"
          :aria-pressed="'active' in action ? action.active : undefined"
          :disabled="'disabled' in action && action.disabled"
          @mousedown.prevent
          @click="action.run"
        >
          <component :is="action.icon" />
        </Button>
      </template>
      <div class="ml-auto flex items-center gap-1"><slot name="actions" /></div>
    </div>

    <EditorContent :editor="editor" class="texte" />
  </div>
</template>

<style scoped>
.texte {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.125rem;
  line-height: 1.8;
  overflow-wrap: anywhere;
}
.texte :deep(p) {
  margin-bottom: 1em;
}
.texte :deep(:is(h1, h2, h3)) {
  margin: 1.5em 0 0.5em;
  font-size: 1.35rem;
  font-weight: 600;
}
.texte :deep(blockquote) {
  margin-bottom: 1em;
  border-left: 3px solid var(--border);
  padding-left: 1em;
  color: var(--muted-foreground);
}
.texte :deep(:is(ul, ol)) {
  margin-bottom: 1em;
  padding-left: 1.5em;
}
.texte :deep(ul) {
  list-style: disc;
}
.texte :deep(ol) {
  list-style: decimal;
}
.texte :deep(li p) {
  margin-bottom: 0.25em;
}
.texte :deep(a) {
  text-decoration: underline;
}
.texte :deep(hr) {
  margin: 2em auto;
  width: 30%;
  border-color: var(--muted-foreground);
}
.texte :deep(p.is-editor-empty:first-child::before) {
  float: left;
  height: 0;
  color: var(--muted-foreground);
  content: attr(data-placeholder);
  pointer-events: none;
}
</style>
