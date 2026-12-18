import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Copy, KeyRound, Trash2, X } from 'lucide-react'
import { apiFetch } from '../auth'

type TokenRow = {
  id: string
  name: string
  scopes: string[]
  created_at: number
  last_used_at?: number | null
  expires_at?: number | null
  revoked_at?: number | null
}

export function ApiTokenDialog({ onClose }: { onClose: () => void }) {
  const [tokens, setTokens] = useState<TokenRow[]>([])
  const [name, setName] = useState('')
  const [access, setAccess] = useState<'read_only' | 'read_write'>('read_write')
  const [createdToken, setCreatedToken] = useState('')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const load = async () => {
    const response = await apiFetch('/api-tokens')
    if (!response.ok) throw new Error('Falha ao carregar a lista de tokens')
    const data = await response.json()
    setTokens(data.tokens || [])
  }

  useEffect(() => { load().catch((err) => setError(err.message)) }, [])
  useEffect(() => {
    const handler = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])

  const create = async () => {
    if (!name.trim()) return
    setSubmitting(true); setError('')
    try {
      const response = await apiFetch('/api-tokens', { method: 'POST', body: JSON.stringify({ name: name.trim(), access }) })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || 'Falha ao criar o token')
      setCreatedToken(data.token); setName(''); await load()
    } catch (err) { setError(err instanceof Error ? err.message : 'Falha ao criar o token') }
    finally { setSubmitting(false) }
  }

  const revoke = async (id: string) => {
    if (!window.confirm('Depois de revogado, este token deixa de valer na hora. Revogar?')) return
    const response = await apiFetch(`/api-tokens/${id}`, { method: 'DELETE' })
    if (response.ok) await load()
  }

  const copy = async () => {
    await navigator.clipboard.writeText(createdToken)
    setCopied(true); window.setTimeout(() => setCopied(false), 1500)
  }

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/35 px-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" aria-labelledby="api-token-title" className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl">
        <div className="flex items-center border-b border-gray-100 px-5 py-4">
          <KeyRound size={18} className="mr-2 text-blue-600" />
          <h2 id="api-token-title" className="font-semibold text-gray-800">Gerenciar API</h2>
          <button onClick={onClose} className="ml-auto rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700" aria-label="Fechar"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto p-5">
          <p className="mb-4 text-sm leading-6 text-gray-500">
            O token vale apenas para <code>/api/v1/*</code>. O valor completo só é exibido uma vez. Guarde como uma senha.
            <a
              href="/api-docs"
              target="_blank"
              rel="noreferrer"
              className="ml-1 text-blue-600 hover:underline"
            >
              Ver documentação da API
            </a>
          </p>
          <div className="flex flex-col gap-2 rounded-lg bg-gray-50 p-3 sm:flex-row">
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: agente local" maxLength={100} className="min-h-10 flex-1 rounded-md border border-gray-200 bg-white px-3 text-sm outline-none focus:border-blue-400" />
            <select value={access} onChange={(event) => setAccess(event.target.value as typeof access)} className="min-h-10 rounded-md border border-gray-200 bg-white px-3 text-sm">
              <option value="read_write">Leitura e escrita</option><option value="read_only">Somente leitura</option>
            </select>
            <button disabled={!name.trim() || submitting} onClick={create} className="min-h-10 rounded-md bg-blue-600 px-4 text-sm text-white hover:bg-blue-700 disabled:opacity-50">{submitting ? 'Criando…' : 'Criar token'}</button>
          </div>
          {createdToken && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
              <p className="mb-2 text-sm font-medium text-amber-900">Copie agora; depois de fechar não dá para ver de novo</p>
              <div className="flex items-start gap-2"><code className="min-w-0 flex-1 break-all rounded bg-white p-2 text-xs text-gray-700">{createdToken}</code><button onClick={copy} className="rounded-md border border-amber-300 bg-white p-2 text-amber-800">{copied ? <Check size={16} /> : <Copy size={16} />}</button></div>
            </div>
          )}
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          <div className="mt-6 space-y-2">
            {tokens.map((token) => (
              <div key={token.id} className="flex items-center gap-3 rounded-lg border border-gray-100 p-3">
                <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium text-gray-800">{token.name}</div><div className="mt-1 truncate font-mono text-xs text-gray-400">{token.id} · {token.scopes.length} scopes</div></div>
                <div className="hidden text-right text-xs text-gray-400 sm:block">{new Date(token.created_at).toLocaleDateString()}<br />{token.revoked_at ? 'Revogado' : token.last_used_at ? 'Usado' : 'Não usado'}</div>
                {!token.revoked_at && <button onClick={() => revoke(token.id)} className="rounded-md p-2 text-gray-400 hover:bg-red-50 hover:text-red-600" title="Desfazer"><Trash2 size={16} /></button>}
              </div>
            ))}
            {!tokens.length && <p className="py-6 text-center text-sm text-gray-400">Nenhum token criado</p>}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
