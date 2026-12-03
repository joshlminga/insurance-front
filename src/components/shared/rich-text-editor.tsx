import { cn } from '@/lib/utils'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Bold, Italic, Link2, List, ListOrdered, Underline } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'

type RichTextEditorProps = {
  /** The HTML shown in the editor. */
  value: string
  /** Called with the new HTML each time the user types. Empty editor gives "". */
  onChange: (html: string) => void
  id?: string
  className?: string
}

/** One toolbar button. `active` paints it red while the cursor sits inside bold/italic/etc. */
function ToolbarButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      // onMouseDown + preventDefault keeps the text selection while the button is clicked.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        'flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted',
        active && 'bg-red-50 text-[#C20C0C]',
      )}
    >
      {children}
    </button>
  )
}

/**
 * A small rich-text box built on Tiptap (a React editor library).
 * It only offers what the claims email API keeps: bold, italic, underline, links and lists.
 * Think of it as a <textarea> that reads and writes an HTML string.
 */
export function RichTextEditor({ value, onChange, id, className }: RichTextEditorProps) {
  const editor = useEditor({
    // StarterKit is a bundle of editor features. We switch off the ones the email cannot show.
    extensions: [
      StarterKit.configure({
        heading: false,
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        link: { openOnClick: false },
      }),
    ],
    content: value,
    editorProps: {
      attributes: {
        ...(id ? { id } : {}),
        class:
          'min-h-[200px] px-4 py-3 text-sm leading-relaxed focus:outline-none '
          + '[&_p]:my-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 '
          + '[&_a]:text-[#C20C0C] [&_a]:underline',
      },
    },
    onUpdate: ({ editor: current }) => {
      onChange(current.isEmpty ? '' : current.getHTML())
    },
  })

  // Which formats are on at the cursor right now (so the buttons can light up).
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current?.isActive('bold') ?? false,
      italic: current?.isActive('italic') ?? false,
      underline: current?.isActive('underline') ?? false,
      link: current?.isActive('link') ?? false,
      bulletList: current?.isActive('bulletList') ?? false,
      orderedList: current?.isActive('orderedList') ?? false,
    }),
  })

  // When the parent changes the text from outside (for example a template preview), show it.
  useEffect(() => {
    if (!editor) return
    const current = editor.isEmpty ? '' : editor.getHTML()
    if (value !== current) {
      editor.commands.setContent(value, { emitUpdate: false })
    }
  }, [editor, value])

  if (!editor) return null

  const askForLink = () => {
    const previous = editor.getAttributes('link').href as string | undefined
    const url = window.prompt('Link address (leave empty to remove the link)', previous ?? 'https://')
    if (url === null) return
    if (url.trim() === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run()
  }

  return (
    <div className={cn('overflow-hidden rounded-xl border border-border/70 bg-background', className)}>
      <div className="flex items-center gap-0.5 border-b border-border/60 bg-muted/30 px-2 py-1.5">
        <ToolbarButton label="Bold" active={active?.bold ?? false} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton label="Italic" active={active?.italic ?? false} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton label="Underline" active={active?.underline ?? false} onClick={() => editor.chain().focus().toggleUnderline().run()}>
          <Underline className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton label="Link" active={active?.link ?? false} onClick={askForLink}>
          <Link2 className="size-3.5" />
        </ToolbarButton>
        <span className="mx-1 h-4 w-px bg-border" />
        <ToolbarButton label="Bullet list" active={active?.bulletList ?? false} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <List className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton label="Numbered list" active={active?.orderedList ?? false} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListOrdered className="size-3.5" />
        </ToolbarButton>
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}
