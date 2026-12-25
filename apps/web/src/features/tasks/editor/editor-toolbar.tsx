/** Formatting buttons of the editor. Each also has the usual keyboard shortcut. */
import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import clsx from 'clsx';
import {
  Bold,
  Code,
  Heading2,
  Italic,
  List,
  ListOrdered,
  SquareCode,
  TextQuote,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IconButton, iconSize } from '@zensuite/ui';

type Format =
  | 'bold'
  | 'italic'
  | 'code'
  | 'heading'
  | 'bulletList'
  | 'orderedList'
  | 'blockquote'
  | 'codeBlock';

const formats: Record<Format, { icon: LucideIcon; toggle: (editor: Editor) => void }> = {
  bold: { icon: Bold, toggle: (editor) => editor.chain().focus().toggleBold().run() },
  italic: { icon: Italic, toggle: (editor) => editor.chain().focus().toggleItalic().run() },
  code: { icon: Code, toggle: (editor) => editor.chain().focus().toggleCode().run() },
  heading: {
    icon: Heading2,
    toggle: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  bulletList: { icon: List, toggle: (editor) => editor.chain().focus().toggleBulletList().run() },
  orderedList: {
    icon: ListOrdered,
    toggle: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
  blockquote: {
    icon: TextQuote,
    toggle: (editor) => editor.chain().focus().toggleBlockquote().run(),
  },
  codeBlock: {
    icon: SquareCode,
    toggle: (editor) => editor.chain().focus().toggleCodeBlock().run(),
  },
};
const formatNames = Object.keys(formats) as Format[];

export function EditorToolbar({ editor }: { editor: Editor }) {
  const { t } = useTranslation();
  const activeFormats = useEditorState({
    editor,
    selector: ({ editor: current }) => formatNames.filter((name) => current.isActive(name)),
  });

  return (
    <div
      role="toolbar"
      aria-label={t('editor.formatting')}
      className="flex flex-wrap gap-0.5 border-b border-line p-1"
    >
      {formatNames.map((name) => {
        const { icon: Icon, toggle } = formats[name];
        const isActive = activeFormats.includes(name);
        return (
          <IconButton
            key={name}
            label={t(`editor.formats.${name}`)}
            icon={<Icon aria-hidden size={iconSize.small} />}
            aria-pressed={isActive}
            onClick={() => toggle(editor)}
            className={clsx('size-8', isActive && 'bg-surface-selected text-accent-ink')}
          />
        );
      })}
    </div>
  );
}
