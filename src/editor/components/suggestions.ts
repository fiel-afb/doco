import { ReactRenderer } from '@tiptap/react'
import tippy from 'tippy.js'
import CommandList from './CommandList'
import { Heading1, Heading2, Heading3, List, ListOrdered, ListTodo, Quote, Code, Network, ImageIcon, FileCode, Table, Minus, Lightbulb, Sheet } from 'lucide-react'
import type { EditorImageUploader } from '../imageUtils'

export const getSuggestionItems = ({
    query,
    uploadImage,
    plantUMLAvailable = false,
}: {
    query: string
    uploadImage?: EditorImageUploader | null
    plantUMLAvailable?: boolean
}) => {
    const items = [
        {
            title: 'Título 1 (H1)',
            description: 'Título de seção grande',
            keywords: ['h1', 'heading1', 'yjbt'],
            icon: Heading1,
            command: ({ editor, range }: any) => {
                editor.chain().focus().deleteRange(range).setNode('heading', { level: 1 }).run()
            },
        },
        {
            title: 'Título 2 (H2)',
            description: 'Título de seção média',
            keywords: ['h2', 'heading2', 'ejbt'],
            icon: Heading2,
            command: ({ editor, range }: any) => {
                editor.chain().focus().deleteRange(range).setNode('heading', { level: 2 }).run()
            },
        },
        {
            title: 'Título 3 (H3)',
            description: 'Título de seção pequena',
            keywords: ['h3', 'heading3', 'sjbt'],
            icon: Heading3,
            command: ({ editor, range }: any) => {
                editor.chain().focus().deleteRange(range).setNode('heading', { level: 3 }).run()
            },
        },
        {
            title: 'Lista com marcadores',
            description: 'Lista simples de itens',
            keywords: ['list', 'bullet', 'wxlb'],
            icon: List,
            command: ({ editor, range }: any) => {
                editor.chain().focus().deleteRange(range).toggleBulletList().run()
            },
        },
        {
            title: 'Lista numerada',
            description: 'Lista com numeração',
            keywords: ['ordered', 'numbered', 'list', 'yxlb'],
            icon: ListOrdered,
            command: ({ editor, range }: any) => {
                editor.chain().focus().deleteRange(range).toggleOrderedList().run()
            },
        },
        {
            title: 'Lista de tarefas',
            description: 'Tarefas com caixa de seleção',
            keywords: ['task', 'todo', 'rwlb'],
            icon: ListTodo,
            command: ({ editor, range }: any) => {
                editor.chain().focus().deleteRange(range).toggleTaskList().run()
            },
        },
        {
            title: 'Citação',
            description: 'Destacar um trecho citado',
            keywords: ['quote', 'blockquote', 'yy'],
            icon: Quote,
            command: ({ editor, range }: any) => {
                editor.chain().focus().deleteRange(range).setBlockquote().run()
            },
        },
        {
            title: 'Bloco de código',
            description: 'Trecho de código',
            keywords: ['code', 'codeblock', 'dmk'],
            icon: Code,
            command: ({ editor, range }: any) => {
                editor.chain().focus().deleteRange(range).setCodeBlock().run()
            },
        },
        {
            title: 'Imagem',
            description: 'Enviar ou colar imagem',
            keywords: ['image', 'picture', 'tp'],
            icon: ImageIcon,
            hidden: !uploadImage,
            command: ({ editor, range }: any) => {
                editor.chain().focus().deleteRange(range).run()
                const input = document.createElement('input')
                input.type = 'file'
                input.accept = 'image/*'
                let uploading = false
                input.onchange = async (e) => {
                    const file = (e.target as HTMLInputElement).files?.[0]
                    if (!file || uploading) return
                    uploading = true
                    try {
                        if (!uploadImage) throw new Error('Este editor não tem processador de imagens configurado')
                        const image = await uploadImage(file)
                        editor.chain().focus().setImage({ src: image.src, attachmentId: image.id }).run()
                    } catch (err) {
                        console.error('Upload failed:', err)
                        alert(err instanceof Error ? err.message : 'Falha ao enviar a imagem')
                    } finally {
                        uploading = false
                    }
                }
                input.click()
            },
        },
        {
            title: 'Fluxograma (Mermaid)',
            description: 'Diagrama a partir de texto',
            keywords: ['mermaid', 'flowchart', 'lct'],
            icon: Network,
            command: ({ editor, range }: any) => {
                editor.chain().focus().deleteRange(range).insertContent({
                    type: 'mermaidBlock',
                    attrs: {
                        code: 'graph TD\n  A[Início] --> B[Processamento]\n  B --> C[Fim]'
                    }
                }).run()
            },
        },
        {
            title: 'Diagrama UML (PlantUML)',
            description: 'Diagrama UML a partir de texto',
            keywords: ['plantuml', 'uml', 'sequence'],
            icon: FileCode,
            hidden: !plantUMLAvailable,
            command: ({ editor, range }: any) => {
                editor.chain().focus().deleteRange(range).insertContent({
                    type: 'plantUMLBlock',
                    attrs: {
                        code: '@startuml\nAlice -> Bob: Olá\nBob --> Alice: Olá!\n@enduml'
                    }
                }).run()
            },
        },
        {
            title: 'Tabela',
            description: 'Inserir tabela editável',
            keywords: ['table', 'bg'],
            icon: Table,
            command: ({ editor, range }: any) => {
                editor.chain().focus().deleteRange(range)
                    .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                    .run()
            },
        },
        {
            title: 'Planilha incorporada',
            description: 'Inserir planilha com fórmulas, filtros e CSV',
            keywords: ['spreadsheet', 'sheet', 'excel', 'dzbg'],
            icon: Sheet,
            command: ({ editor, range }: any) => {
                editor.chain().focus().deleteRange(range).insertContent({
                    type: 'spreadsheetBlock',
                }).run()
            },
        },
        {
            title: 'Bloco de destaque',
            description: 'Bloco colorido com ícone',
            keywords: ['callout', 'highlight', 'glk'],
            icon: Lightbulb,
            command: ({ editor, range }: any) => {
                editor.chain().focus().deleteRange(range).insertContent({
                    type: 'calloutBlock',
                    content: [{ type: 'paragraph' }],
                }).run()
            },
        },
        {
            title: 'Divisor',
            description: 'Inserir linha divisória horizontal',
            keywords: ['divider', 'hr', 'fgx'],
            icon: Minus,
            command: ({ editor, range }: any) => {
                editor.chain().focus().deleteRange(range).setHorizontalRule().run()
            },
        }
    ]

    return items.filter(item => {
        if (item.hidden) return false
        const q = query.toLowerCase()
        return item.title.toLowerCase().includes(q) || item.keywords?.some((k: string) => k.startsWith(q))
    })
}

export const renderItems = () => {
    let component: any
    let popup: any

    return {
        onStart: (props: any) => {
            component = new ReactRenderer(CommandList, {
                props,
                editor: props.editor,
            })

            if (!props.clientRect) {
                return
            }

            popup = tippy('body', {
                getReferenceClientRect: props.clientRect,
                appendTo: () => document.body,
                content: component.element,
                showOnCreate: true,
                interactive: true,
                trigger: 'manual',
                placement: 'bottom-start',
                maxWidth: 'none',
                offset: [0, 6],
            })
        },

        onUpdate(props: any) {
            component?.updateProps(props)

            if (!props.clientRect || !popup?.[0]) {
                return
            }

            popup[0].setProps({
                getReferenceClientRect: props.clientRect,
            })
        },

        onKeyDown(props: any) {
            if (props.event.key === 'Escape') {
                popup?.[0]?.hide()
                return true
            }

            return component?.ref?.onKeyDown(props) ?? false
        },

        onExit() {
            popup?.[0]?.destroy()
            component?.destroy()
            popup = undefined
            component = undefined
        },
    }
}
