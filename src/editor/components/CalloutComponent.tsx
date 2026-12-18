import { NodeViewWrapper, NodeViewContent } from '@tiptap/react'
import { useState, useRef } from 'react'

const CALLOUT_PRESETS: { emoji: string; color: string; label: string }[] = [
    { emoji: '💡', color: 'blue', label: 'Dica' },
    { emoji: '⚠️', color: 'yellow', label: 'Aviso' },
    { emoji: '❌', color: 'red', label: 'Perigo' },
    { emoji: '✅', color: 'green', label: 'Sucesso' },
    { emoji: '📝', color: 'gray', label: 'Nota' },
    { emoji: '🔥', color: 'orange', label: 'Importante' },
    { emoji: '💜', color: 'purple', label: 'Ideia' },
]

export function CalloutComponent({ node, updateAttributes }: any) {
    const [showPicker, setShowPicker] = useState(false)
    const btnRef = useRef<HTMLButtonElement>(null)
    const { emoji, color } = node.attrs

    return (
        <NodeViewWrapper className={`callout callout-${color}`} data-type="callout">
            <button
                ref={btnRef}
                className="callout-emoji-btn"
                contentEditable={false}
                onClick={() => setShowPicker(!showPicker)}
            >
                {emoji}
            </button>
            {showPicker && (
                <div className="callout-picker" contentEditable={false}>
                    {CALLOUT_PRESETS.map(p => (
                        <button
                            key={p.color}
                            className="callout-picker-item"
                            onClick={() => {
                                updateAttributes({ emoji: p.emoji, color: p.color })
                                setShowPicker(false)
                            }}
                        >
                            <span>{p.emoji}</span>
                            <span className="text-xs text-gray-500">{p.label}</span>
                        </button>
                    ))}
                </div>
            )}
            <NodeViewContent className="callout-content" />
        </NodeViewWrapper>
    )
}
