import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { Editor } from '@tiptap/react'
import { BubbleMenu as TiptapBubbleMenu } from '@tiptap/react/menus'
import * as Popover from '@radix-ui/react-popover'
import {
    AlignCenter, AlignLeft, AlignRight, ArrowDownToLine, ArrowUpToLine,
    Bold, Check, ChevronDown, Code, Copy, CopyPlus, FileText, Highlighter,
    Italic, Lightbulb, Link as LinkIcon, List, ListChecks, ListOrdered,
    Minus, MoreHorizontal, Pilcrow, Plus, Quote, Scissors, Strikethrough,
    Trash2, Type, Underline, ChevronsUpDown, Heading1, Heading2, Heading3,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { LinkPopover } from './LinkPopover'
import {
    convertSelectedBlocks, duplicateSelectedBlocks, getTopLevelSelection,
    insertParagraphBelow, moveSelectedBlocks, toggleCurrentBlockCollapse,
    type ConvertibleBlock,
} from '../editorBlockCommands'
import { actionTooltip, shortcutLabel, type EditorShortcutId } from '../editorShortcuts'

type MarkdownStorage = { getMarkdown?: () => string }

type ToolbarButtonProps = {
    icon: LucideIcon
    label: string
    shortcut?: EditorShortcutId
    active?: boolean
    danger?: boolean
    onClick?: () => void
}

const ToolbarButton = ({ icon: Icon, label, shortcut, active, danger, onClick }: ToolbarButtonProps) => (
    <button
        type="button"
        onClick={onClick}
        className={`p-2 m-0.5 rounded-lg transition-colors outline-none
            ${danger ? 'text-[var(--danger)] hover:bg-[var(--surface-danger)]' : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]'}
            ${active ? 'bg-[var(--surface-hover)] text-[var(--accent)] ring-1 ring-[var(--border-strong)]' : ''}`}
        title={actionTooltip(label, shortcut)}
        aria-label={actionTooltip(label, shortcut)}
    >
        <Icon className="w-4 h-4" />
    </button>
)

type MenuActionProps = {
    icon: LucideIcon
    label: string
    shortcut: EditorShortcutId
    active?: boolean
    disabled?: boolean
    disabledReason?: string
    danger?: boolean
    onClick: () => void
}

const MenuAction = ({ icon: Icon, label, shortcut, active, disabled, disabledReason, danger, onClick }: MenuActionProps) => (
    <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={actionTooltip(label, shortcut, disabled ? disabledReason : undefined)}
        className={`flex w-full items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-left transition-colors
            ${disabled ? 'cursor-not-allowed text-[#b0aea5]' : danger ? 'text-[#b53333] hover:bg-[#f8ebe6]' : 'text-[#4d4c48] hover:bg-[#f0eee6]'}
            ${active ? 'bg-[var(--surface-hover)]' : ''}`}
    >
        <Icon className="w-4 h-4 shrink-0 opacity-70" />
        <span className="flex-1">{label}</span>
        {active && <Check className="w-3.5 h-3.5 text-[var(--accent)]" />}
        <kbd className="font-sans text-[13px] leading-none font-medium tracking-[0.01em] text-[var(--text-secondary)]">
            {shortcutLabel(shortcut)}
        </kbd>
    </button>
)

const MenuDivider = () => <div className="h-px bg-[var(--border-subtle)] my-1" />

export const FloatingToolbar = ({ editor }: { editor: Editor }) => {
    const [linkPopover, setLinkPopover] = useState<{ top: number; left: number } | null>(null)
    const [typeOpen, setTypeOpen] = useState(false)
    const [alignOpen, setAlignOpen] = useState(false)
    const [moreOpen, setMoreOpen] = useState(false)
    const [, forceUpdate] = useState({})
    const toolbarRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const handleUpdate = () => forceUpdate({})
        editor.on('selectionUpdate', handleUpdate)
        editor.on('transaction', handleUpdate)
        return () => {
            editor.off('selectionUpdate', handleUpdate)
            editor.off('transaction', handleUpdate)
        }
    }, [editor])

    const selectionRange = getTopLevelSelection(editor)
    const isSingleBlock = selectionRange?.count === 1
    const singleBlockReason = 'Indisponível em seleção de vários blocos'

    const shouldShowBubbleMenu = useCallback(({ editor, state }: {
        editor: Editor
        state: Editor['state']
    }) => {
        const { from, to } = state.selection
        return (from !== to || editor.isActive('image'))
            && !editor.isActive('codeBlock')
            && !editor.isActive('mermaidBlock')
            && !editor.isActive('plantUMLBlock')
            && !editor.isActive('spreadsheetBlock')
    }, [])

    const refocusEditorAfterMenuClose = () => {
        requestAnimationFrame(() => editor.commands.focus())
    }

    const closeMoreMenu = () => {
        setMoreOpen(false)
        refocusEditorAfterMenuClose()
    }

    const openLink = () => {
        const { from } = editor.state.selection
        const coords = editor.view.coordsAtPos(from)
        setLinkPopover({ top: coords.top - 44, left: coords.left })
    }

    const convert = (type: ConvertibleBlock, level?: number) => {
        convertSelectedBlocks(editor, type, level)
        setTypeOpen(false)
        refocusEditorAfterMenuClose()
    }

    const copySelectionAsText = () => {
        const { from, to } = editor.state.selection
        const text = editor.state.doc.textBetween(from, to, '\n')
        if (text) void navigator.clipboard.writeText(text)
        closeMoreMenu()
    }

    const copySelectionAsMarkdown = () => {
        const { from, to } = editor.state.selection
        const text = editor.state.doc.textBetween(from, to, '\n')
        const markdownStorage = (editor.storage as unknown as { markdown?: MarkdownStorage }).markdown
        const markdown = markdownStorage?.getMarkdown?.() || text
        const firstLine = text.split('\n')[0]?.slice(0, 20)
        const matched = firstLine
            ? markdown.split('\n').filter((line: string) => line.includes(firstLine))
            : []
        void navigator.clipboard.writeText(matched.length ? matched.join('\n') : text)
        closeMoreMenu()
    }

    const nativeClipboardAction = (command: 'cut' | 'copy') => {
        editor.commands.focus()
        document.execCommand(command)
        closeMoreMenu()
    }

    const blockTypeItems: Array<{
        icon: LucideIcon
        label: string
        shortcut: EditorShortcutId
        type: ConvertibleBlock
        level?: number
        active: boolean
        dividerBefore?: boolean
    }> = [
        { icon: Pilcrow, label: 'Texto', shortcut: 'paragraph', type: 'paragraph', active: editor.isActive('paragraph') },
        { icon: Heading1, label: 'Título 1', shortcut: 'heading1', type: 'heading', level: 1, active: editor.isActive('heading', { level: 1 }) },
        { icon: Heading2, label: 'Título 2', shortcut: 'heading2', type: 'heading', level: 2, active: editor.isActive('heading', { level: 2 }) },
        { icon: Heading3, label: 'Título 3', shortcut: 'heading3', type: 'heading', level: 3, active: editor.isActive('heading', { level: 3 }) },
        { icon: List, label: 'Lista com marcadores', shortcut: 'bulletList', type: 'bulletList', active: editor.isActive('bulletList'), dividerBefore: true },
        { icon: ListOrdered, label: 'Lista numerada', shortcut: 'orderedList', type: 'orderedList', active: editor.isActive('orderedList') },
        { icon: ListChecks, label: 'Lista de tarefas', shortcut: 'taskList', type: 'taskList', active: editor.isActive('taskList') },
        { icon: Quote, label: 'Citação', shortcut: 'blockquote', type: 'blockquote', active: editor.isActive('blockquote'), dividerBefore: true },
        { icon: Code, label: 'Bloco de código', shortcut: 'codeBlock', type: 'codeBlock', active: editor.isActive('codeBlock') },
        { icon: Lightbulb, label: 'Bloco de destaque', shortcut: 'calloutBlock', type: 'calloutBlock', active: editor.isActive('calloutBlock') },
        { icon: Minus, label: 'Divisor', shortcut: 'horizontalRule', type: 'horizontalRule', active: editor.isActive('horizontalRule') },
    ]

    const textButtons: ToolbarButtonProps[] = [
        { icon: Bold, label: 'Negrito', shortcut: 'bold', active: editor.isActive('bold'), onClick: () => editor.chain().focus().toggleBold().run() },
        { icon: Italic, label: 'Itálico', shortcut: 'italic', active: editor.isActive('italic'), onClick: () => editor.chain().focus().toggleItalic().run() },
        { icon: Underline, label: 'Sublinhado', shortcut: 'underline', active: editor.isActive('underline'), onClick: () => editor.chain().focus().toggleUnderline().run() },
        { icon: Strikethrough, label: 'Tachado', shortcut: 'strike', active: editor.isActive('strike'), onClick: () => editor.chain().focus().toggleStrike().run() },
        { icon: Code, label: 'Código em linha', shortcut: 'inlineCode', active: editor.isActive('code'), onClick: () => editor.chain().focus().toggleCode().run() },
        { icon: Highlighter, label: 'Destaque', shortcut: 'highlight', active: editor.isActive('highlight'), onClick: () => editor.chain().focus().toggleHighlight().run() },
        { icon: LinkIcon, label: 'Link', shortcut: 'link', active: editor.isActive('link') || !!linkPopover, onClick: openLink },
    ]

    const isImage = editor.isActive('image')
    const isUnsupportedBlock = editor.isActive('codeBlock')
        || editor.isActive('mermaidBlock') || editor.isActive('plantUMLBlock')

    return (
        <>
            {linkPopover && (
                <LinkPopover
                    editor={editor}
                    pos={linkPopover}
                    initialUrl={editor.getAttributes('link').href || ''}
                    isEdit={editor.isActive('link')}
                    onClose={() => setLinkPopover(null)}
                />
            )}
            <TiptapBubbleMenu
                editor={editor}
                shouldShow={shouldShowBubbleMenu}
                className="doco-editor-floating-ui flex overflow-visible border border-[var(--border-subtle)] rounded-xl shadow-[0_4px_24px_rgba(0,0,0,0.08)] bg-[var(--surface-elevated)] z-50"
            >
                <div ref={toolbarRef} className="flex px-1 items-center outline-none">
                    {!isImage && !isUnsupportedBlock && (
                        <>
                            <Popover.Root open={typeOpen} onOpenChange={setTypeOpen}>
                                <Popover.Trigger asChild>
                                    <button
                                        type="button"
                                        className="flex items-center gap-0.5 p-2 m-0.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] outline-none"
                                        title="Converter tipo de bloco"
                                        aria-label="Abrir menu de conversão de bloco"
                                    >
                                        <Type className="w-4 h-4" />
                                        <ChevronDown className="w-3 h-3" />
                                    </button>
                                </Popover.Trigger>
                                <Popover.Portal>
                                    <Popover.Content
                                        sideOffset={8}
                                        align="start"
                                        onOpenAutoFocus={event => event.preventDefault()}
                                        onCloseAutoFocus={event => event.preventDefault()}
                                        className="doco-editor-floating-ui z-[60] w-56 max-h-[360px] overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-1.5 text-sm shadow-[0_4px_24px_rgba(0,0,0,0.10)] outline-none"
                                    >
                                        {blockTypeItems.map(item => (
                                            <Fragment key={item.shortcut}>
                                                {item.dividerBefore && <MenuDivider />}
                                                <MenuAction
                                                    {...item}
                                                    disabled={item.type === 'horizontalRule' && !isSingleBlock}
                                                    disabledReason="Não é possível converter várias linhas em divisor"
                                                    onClick={() => convert(item.type, item.level)}
                                                />
                                            </Fragment>
                                        ))}
                                    </Popover.Content>
                                </Popover.Portal>
                            </Popover.Root>
                            <div className="w-px h-5 bg-[var(--border-subtle)] mx-0.5" />
                            {textButtons.map(item => <ToolbarButton key={item.shortcut} {...item} />)}
                            <div className="w-px h-5 bg-[var(--border-subtle)] mx-0.5" />
                        </>
                    )}

                    <Popover.Root open={alignOpen} onOpenChange={setAlignOpen}>
                        <Popover.Trigger
                            className="p-2 m-0.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] outline-none"
                            title="Alinhamento"
                            aria-label="Abrir menu de alinhamento"
                        >
                            <AlignLeft className="w-4 h-4" />
                        </Popover.Trigger>
                        <Popover.Portal>
                            <Popover.Content
                                sideOffset={8}
                                align="end"
                                onOpenAutoFocus={event => event.preventDefault()}
                                onCloseAutoFocus={event => event.preventDefault()}
                                className="doco-editor-floating-ui z-[60] w-48 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-1.5 text-sm shadow-[0_4px_24px_rgba(0,0,0,0.10)] outline-none"
                            >
                                <MenuAction icon={AlignLeft} label="Alinhar à esquerda" shortcut="alignLeft" active={editor.isActive({ textAlign: 'left' })} onClick={() => { editor.chain().focus().setTextAlign('left').run(); setAlignOpen(false); refocusEditorAfterMenuClose() }} />
                                <MenuAction icon={AlignCenter} label="Centralizar" shortcut="alignCenter" active={editor.isActive({ textAlign: 'center' })} onClick={() => { editor.chain().focus().setTextAlign('center').run(); setAlignOpen(false); refocusEditorAfterMenuClose() }} />
                                <MenuAction icon={AlignRight} label="Alinhar à direita" shortcut="alignRight" active={editor.isActive({ textAlign: 'right' })} onClick={() => { editor.chain().focus().setTextAlign('right').run(); setAlignOpen(false); refocusEditorAfterMenuClose() }} />
                            </Popover.Content>
                        </Popover.Portal>
                    </Popover.Root>

                    {!isImage && (
                        <Popover.Root open={moreOpen} onOpenChange={setMoreOpen}>
                            <Popover.Trigger
                                className="p-2 m-0.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] outline-none"
                                title="Mais ações"
                                aria-label="Abrir menu de mais ações"
                            >
                                <MoreHorizontal className="w-4 h-4" />
                            </Popover.Trigger>
                            <Popover.Portal>
                                <Popover.Content
                                    sideOffset={8}
                                    align="end"
                                    onOpenAutoFocus={event => event.preventDefault()}
                                    onCloseAutoFocus={event => event.preventDefault()}
                                    className="doco-editor-floating-ui z-[60] w-60 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-1.5 text-sm shadow-[0_4px_24px_rgba(0,0,0,0.10)] outline-none"
                                >
                                    <MenuAction icon={Scissors} label="Recortar" shortcut="cut" onClick={() => nativeClipboardAction('cut')} />
                                    <MenuAction icon={Copy} label="Copiar" shortcut="copy" onClick={() => nativeClipboardAction('copy')} />
                                    <MenuAction icon={FileText} label="Copiar como texto puro" shortcut="copyAsText" onClick={copySelectionAsText} />
                                    <MenuAction icon={Code} label="Copiar como Markdown" shortcut="copyAsMarkdown" onClick={copySelectionAsMarkdown} />
                                    <MenuDivider />
                                    <MenuAction icon={CopyPlus} label="Copiar bloco" shortcut="duplicate" onClick={() => { duplicateSelectedBlocks(editor); closeMoreMenu() }} />
                                    <MenuAction icon={ArrowUpToLine} label="Mover para cima" shortcut="moveUp" onClick={() => { moveSelectedBlocks(editor, 'up'); closeMoreMenu() }} />
                                    <MenuAction icon={ArrowDownToLine} label="Mover para baixo" shortcut="moveDown" onClick={() => { moveSelectedBlocks(editor, 'down'); closeMoreMenu() }} />
                                    <MenuAction icon={Plus} label="Inserir abaixo" shortcut="addBelow" onClick={() => { insertParagraphBelow(editor); closeMoreMenu() }} />
                                    <MenuAction icon={ChevronsUpDown} label="Recolher ou expandir" shortcut="collapse" disabled={!isSingleBlock} disabledReason={singleBlockReason} onClick={() => { toggleCurrentBlockCollapse(editor); closeMoreMenu() }} />
                                    <MenuDivider />
                                    <MenuAction icon={Trash2} label="Excluir seleção" shortcut="delete" danger onClick={() => { editor.chain().focus().deleteSelection().run(); closeMoreMenu() }} />
                                </Popover.Content>
                            </Popover.Portal>
                        </Popover.Root>
                    )}

                    {isImage && <ToolbarButton icon={Trash2} label="Excluir" shortcut="delete" danger onClick={() => editor.chain().focus().deleteSelection().run()} />}
                </div>
            </TiptapBubbleMenu>
        </>
    )
}
