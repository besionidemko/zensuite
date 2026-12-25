/** Editor for formatted text with mentions. Reports its content as HTML after every change. */
import Placeholder from '@tiptap/extension-placeholder';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { PersonReference } from '@zensuite/contracts';
import { EditorToolbar } from './editor-toolbar.tsx';
import { MentionList } from './mention-list.tsx';
import { useMentions } from './use-mentions.ts';

export type RichTextEditorProps = {
  label: string;
  /** Read once. To start over with other text, give the editor a new key. */
  initialHtml: string;
  placeholder: string;
  /** Who can be mentioned. */
  people: readonly PersonReference[];
  autoFocus?: boolean;
  /** An editor without words reports an empty text. */
  onChange: (html: string) => void;
  /** Called for Ctrl+Enter, or Cmd+Enter on a Mac. */
  onSubmit?: () => void;
};

export function RichTextEditor({
  label,
  initialHtml,
  placeholder,
  people,
  autoFocus = false,
  onChange,
  onSubmit,
}: RichTextEditorProps) {
  const { t } = useTranslation();
  const mentions = useMentions(people);
  const submitRef = useRef(onSubmit);
  useEffect(() => {
    submitRef.current = onSubmit;
  });

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false } }),
      Placeholder.configure({ placeholder }),
      mentions.extension,
    ],
    content: initialHtml,
    autofocus: autoFocus ? 'end' : false,
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': label,
        class: 'rich-text min-h-24 px-3 py-2 outline-none pointer-coarse:text-lg',
      },
      handleKeyDown: (_view, event) => {
        if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return false;
        submitRef.current?.();
        return true;
      },
    },
    onUpdate: ({ editor: current }) => onChange(current.isEmpty ? '' : current.getHTML()),
  });

  return (
    <div className="relative rounded-md border border-line-control bg-surface-raised focus-within:border-accent">
      <EditorToolbar editor={editor} />
      <EditorContent editor={editor} />
      {mentions.request && (
        <MentionList
          label={t('editor.mention')}
          people={mentions.request.people}
          activeIndex={mentions.activeIndex}
          position={mentions.request.position}
          onChoose={mentions.request.choose}
        />
      )}
    </div>
  );
}
