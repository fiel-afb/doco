import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, FileArchive, FileCode, FileDown, FileText, FileType, FileUp, LoaderCircle, Mail, Newspaper, X } from 'lucide-react'
import { useAuth } from '../auth'
import PasswordLogin from './PasswordLogin'
import productEditorImage from '../assets/landing/product-editor.png'
import syncAbstractImage from '../assets/landing/sync-abstract.webp'
import { DocoWordmark } from './DocoLogo'
import './HomePage.css'

/** 邮箱验证码 + Google 登录面板，登录成功后由 HomePage 根据 user 状态跳转。 */
const LoginPanel = () => {
  const { googleClientId, signInWithGoogleCredential, requestEmailCode, signInWithEmailCode } = useAuth()
  const buttonRef = useRef<HTMLDivElement>(null)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [emailStep, setEmailStep] = useState<'email' | 'code'>('email')
  const [submitting, setSubmitting] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setInterval(() => setCooldown((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  useEffect(() => {
    if (!googleClientId) return

    let cancelled = false
    const renderButton = () => {
      if (cancelled || !buttonRef.current || !window.google) return
      buttonRef.current.innerHTML = ''
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          if (!response.credential) return
          try {
            setError('')
            await signInWithGoogleCredential(response.credential)
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Falha no login com Google')
          }
        },
      })
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: 'outline',
        size: 'large',
        type: 'standard',
        shape: 'rectangular',
        text: 'signin_with',
        width: 280,
      })
    }

    if (window.google) {
      renderButton()
      return () => { cancelled = true }
    }

    let script = document.querySelector<HTMLScriptElement>('script[src="https://accounts.google.com/gsi/client"]')
    if (!script) {
      script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true
      document.head.appendChild(script)
    }
    script.addEventListener('load', renderButton)
    script.addEventListener('error', () => setError('Falha ao carregar o script de login do Google'))

    return () => {
      cancelled = true
      script?.removeEventListener('load', renderButton)
    }
  }, [googleClientId, signInWithGoogleCredential])

  const sendEmailCode = async () => {
    if (submitting || cooldown > 0) return
    try {
      setSubmitting(true)
      setError('')
      const result = await requestEmailCode(email)
      setEmail(email.trim().toLowerCase())
      setEmailStep('code')
      setCooldown(result.retryAfterSeconds || 60)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao enviar o código')
    } finally {
      setSubmitting(false)
    }
  }

  const verifyEmailCode = async (event: React.FormEvent) => {
    event.preventDefault()
    if (submitting) return
    try {
      setSubmitting(true)
      setError('')
      await signInWithEmailCode(email, code)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha no login por e-mail')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="lp-login-card">
      <h2>Entrar no Doco</h2>
      <PasswordLogin />
      <p className="lp-login-hint" style={{ textAlign: 'center', margin: '2px 0 10px' }}>Ou use o código por e-mail</p>
      <p>Continue com e-mail ou conta Google</p>

      <form onSubmit={emailStep === 'email' ? (event) => { event.preventDefault(); void sendEmailCode() } : verifyEmailCode}>
        {emailStep === 'email' ? (
          <>
            <label htmlFor="login-email">Endereço de e-mail</label>
            <div className="lp-login-field">
              <Mail size={16} />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
                placeholder="name@example.com"
                className="lp-login-input"
              />
            </div>
            <button type="submit" disabled={submitting} className="lp-login-submit">
              {submitting && <LoaderCircle size={15} className="animate-spin" />}
              Enviar código
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => { setEmailStep('email'); setCode(''); setError('') }}
              className="lp-login-back"
            >
              <ArrowLeft size={13} /> Trocar e-mail
            </button>
            <label htmlFor="login-code">Digite o código de 6 dígitos</label>
            <p className="lp-login-hint">Código enviado para {email}</p>
            <input
              id="login-code"
              type="text"
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              required
              pattern="[0-9]{6}"
              placeholder="000000"
              className="lp-login-input lp-login-input--code"
            />
            <button type="submit" disabled={submitting || code.length !== 6} className="lp-login-submit">
              {submitting && <LoaderCircle size={15} className="animate-spin" />}
              Entrar
            </button>
            <button
              type="button"
              disabled={submitting || cooldown > 0}
              onClick={() => void sendEmailCode()}
              className="lp-login-resend"
            >
              {cooldown > 0 ? `${cooldown} s para reenviar` : 'Reenviar código'}
            </button>
          </>
        )}
      </form>

      {googleClientId && (
        <>
          <div className="lp-login-divider">ou</div>
          <div ref={buttonRef} className="lp-login-google" />
        </>
      )}
      {error && <p className="lp-login-error">{error}</p>}
    </div>
  )
}

const FEATURES: ReadonlyArray<{ index: string; title: string; desc: string; href?: string; login?: boolean }> = [
  { index: '01', title: 'Sincronização em tempo real', desc: 'Baseado em Yjs CRDT: continue no celular ou no computador, as edições se mesclam sozinhas', href: '#sync' },
  { index: '02', title: 'Bases de conhecimento', desc: 'Organização em bases, pastas e documentos, sempre à mão', login: true },
  { index: '03', title: 'Diagramas e código', desc: 'Mermaid, PlantUML e realce de código: escrita técnica num só lugar', href: '#create' },
  { index: '04', title: 'Importação e exportação livres', desc: 'Importe Markdown / Word / PDF; exporte um documento ou a base inteira', href: '#io' },
]

const STEPS = [
  { index: 'Ⅰ', title: 'Local primeiro', desc: 'Toda alteração vai antes para o armazenamento local do navegador: edição completa mesmo offline.' },
  { index: 'Ⅱ', title: 'Sincronização incremental', desc: 'Com conexão, só trafegam os deltas binários do Yjs: sincronização leve e rápida, sem disputar sua atenção.' },
  { index: 'Ⅲ', title: 'Mesclagem automática', desc: 'O algoritmo CRDT resolve em segundo plano os conflitos entre dispositivos; você só escreve, e o histórico nunca se perde.' },
] as const

/** 真实产品画面：保留轻量窗口语义，让截图自然融入杂志式版面。 */
const ProductMedia = ({
  src,
  alt,
  label,
  parallax,
}: {
  src: string
  alt: string
  label: string
  parallax?: number
}) => (
  <figure className="lp-product-media" data-reveal data-parallax={parallax}>
    <figcaption className="lp-product-media-bar">
      <span className="lp-product-media-dots" aria-hidden="true"><i /><i /><i /></span>
      <span>{label}</span>
      <span className="lp-product-media-live" aria-hidden="true">Live</span>
    </figcaption>
    <img src={src} alt={alt} loading="lazy" decoding="async" />
  </figure>
)

/** 图表与代码示意：左 Mermaid 源码、右渲染成品，复用产品窗口样式。 */
const CodeDiagramMedia = ({ parallax }: { parallax?: number }) => (
  <figure className="lp-product-media" data-reveal data-parallax={parallax}>
    <figcaption className="lp-product-media-bar">
      <span className="lp-product-media-dots" aria-hidden="true"><i /><i /><i /></span>
      <span>flow.md</span>
      <span className="lp-product-media-live" aria-hidden="true">Mermaid</span>
    </figcaption>
    <div className="lp-code-mock">
      <pre className="lp-code-mock-src" aria-hidden="true"><code>{''}
<span className="c-kw">flowchart</span> LR{'\n'}
{'  '}Ideia <span className="c-arrow">--&gt;</span> Escrita{'\n'}
{'  '}Escrita <span className="c-arrow">--&gt;</span> Publicação{'\n'}
{'  '}Publicação <span className="c-arrow">-.-&gt;</span> <span className="c-node">Ideia</span>
      </code></pre>
      <div className="lp-code-mock-diagram">
        <svg viewBox="0 0 320 92" role="img" aria-label="Fluxograma: ciclo de ideia, escrita e publicação">
          <defs>
            <marker id="lp-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0 0 L8 4 L0 8 z" fill="#98a1b0" />
            </marker>
          </defs>
          <line x1="82" y1="38" x2="116" y2="38" stroke="#98a1b0" markerEnd="url(#lp-arrow)" />
          <line x1="194" y1="38" x2="228" y2="38" stroke="#98a1b0" markerEnd="url(#lp-arrow)" />
          <path d="M 268 62 C 268 84, 44 84, 44 62" fill="none" stroke="#98a1b0" strokeDasharray="4 4" markerEnd="url(#lp-arrow)" />
          <rect x="10" y="20" width="72" height="36" rx="8" fill="#ffffff" stroke="#b9552f" />
          <rect x="122" y="20" width="72" height="36" rx="8" fill="#ffffff" stroke="#b9552f" />
          <rect x="234" y="20" width="72" height="36" rx="8" fill="#fbe9e0" stroke="#b9552f" />
          <text x="46" y="43" textAnchor="middle" fontSize="12" fill="#111827">Ideia</text>
          <text x="158" y="43" textAnchor="middle" fontSize="12" fill="#111827">Escrita</text>
          <text x="270" y="43" textAnchor="middle" fontSize="12" fill="#111827">Publicação</text>
        </svg>
      </div>
    </div>
  </figure>
)

/** 背景幽灵大字：以独立速率随滚动漂移，衬托前景内容的浮动感。 */
const GhostWord = ({ word, speed, style }: { word: string; speed: number; style?: React.CSSProperties }) => (
  <span className="lp-ghost" data-parallax={speed} style={style} aria-hidden="true">{word}</span>
)

/** 落地首页：奢侈品宣传页风格。登录为点击弹出的模态框；
 *  已登录用户可自由浏览首页（入口变为「进入工作区」），
 *  仅当从 /app 被拦截回跳而来时，登录成功后自动续走来源页。 */
export const HomePage = () => {
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const from = (location.state as { from?: string } | null)?.from
  const [scrolled, setScrolled] = useState(false)
  const [loginOpen, setLoginOpen] = useState(false)

  // 登录成功后：关闭弹窗并进入工作区（或被拦截前的来源页）
  useEffect(() => {
    if (!user || !loginOpen) return
    setLoginOpen(false)
    navigate(from && from.startsWith('/app') ? from : '/app', { replace: true })
  }, [user, loginOpen, from, navigate])

  // 登录弹窗：Esc 关闭 + 锁定背景滚动
  useEffect(() => {
    if (!loginOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLoginOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [loginOpen])

  useEffect(() => {
    document.title = 'Doco · Base de conhecimento e espaço de escrita'

    // 锚点平滑滚动仅在本页生效，卸载时还原，避免影响应用内滚动
    const root = document.documentElement
    const previousScrollBehavior = root.style.scrollBehavior
    root.style.scrollBehavior = 'smooth'

    // 滚动视差：data-parallax 元素按各自速率随滚动漂移，
    // 文字、图片与背景大字形成微小的不同步（写在 translate 属性上，
    // 与 data-reveal 的 transform 过渡互不干扰）
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const parallaxItems = reduceMotion
      ? []
      : Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'))
    let raf = 0
    const updateParallax = () => {
      raf = 0
      const viewportCenter = window.innerHeight / 2
      for (const el of parallaxItems) {
        const speed = Number.parseFloat(el.dataset.parallax || '0')
        const rect = el.getBoundingClientRect()
        const distance = rect.top + rect.height / 2 - viewportCenter
        el.style.translate = `0 ${(-distance * speed).toFixed(1)}px`
      }
    }
    const requestParallax = () => {
      if (!raf) raf = requestAnimationFrame(updateParallax)
    }

    const onScroll = () => {
      setScrolled(window.scrollY > 24)
      requestParallax()
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', requestParallax)

    // 滚动浮现：进入视口的元素加 .is-visible，只触发一次
    const items = document.querySelectorAll<HTMLElement>('[data-reveal]')
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.14 },
    )
    items.forEach((item) => observer.observe(item))

    return () => {
      root.style.scrollBehavior = previousScrollBehavior
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', requestParallax)
      if (raf) cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [])

  // 仅当从 /app 被拦截回跳而来且已登录时直接续走；其余情况首页可自由浏览
  if (user && from && from.startsWith('/app')) {
    return <Navigate to={from} replace />
  }

  return (
    <div className="landing">
      <header className={`lp-header${scrolled ? ' is-scrolled' : ''}`}>
        <div className="lp-container lp-header-inner">
          <a href="#top" className="lp-header-brand" aria-label="Página inicial do Doco"><DocoWordmark /></a>
          <nav className="lp-nav">
            <a className="lp-nav-link" href="#features">Recursos</a>
            <a className="lp-nav-link" href="#sync">Colaboração</a>
            <a className="lp-nav-link" href="#data">Dados</a>
            <a className="lp-nav-link" href="/api-docs" target="_blank" rel="noreferrer">Documentação da API</a>
            {user ? (
              <Link className="lp-button" to="/app">Entrar no espaço de trabalho</Link>
            ) : (
              <button type="button" className="lp-button" onClick={() => setLoginOpen(true)}>Entrar</button>
            )}
          </nav>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="lp-hero">
          <GhostWord word="Doco" speed={-0.06} style={{ left: '-3%', bottom: '-10%' }} />
          <div className="lp-container lp-hero-grid">
            <div data-parallax={0.03}>
              <span className="lp-eyebrow" data-reveal>Doco — Base de conhecimento e espaço de escrita</span>
              <h1 className="lp-display lp-hero-title" data-reveal style={{ transitionDelay: '80ms' }}>
                Para as ideias,
                <br />
                um <em>escritório</em>
              </h1>
              <p className="lp-lead lp-hero-lead" data-reveal style={{ transitionDelay: '160ms' }}>
                Edição de texto formatado, sincronização em tempo real, diagramas e código, exportação livre em Markdown — o Doco guarda seus documentos e seu conhecimento, em silêncio, num só lugar.
              </p>
              <div className="lp-hero-actions" data-reveal style={{ transitionDelay: '240ms' }}>
                {user ? (
                  <Link className="lp-button" to="/app">Entrar no espaço de trabalho</Link>
                ) : (
                  <button type="button" className="lp-button" onClick={() => setLoginOpen(true)}>Começar a escrever</button>
                )}
                <a className="lp-button lp-button--ghost" href="#features">Conhecer os recursos</a>
              </div>
              <div className="lp-hero-meta" data-reveal style={{ transitionDelay: '320ms' }}>
                <div className="lp-hero-meta-item"><strong>Local primeiro</strong>Local First</div>
                <div className="lp-hero-meta-item"><strong>Colaboração em tempo real</strong>Yjs · CRDT</div>
                <div className="lp-hero-meta-item"><strong>Exportação livre</strong>Markdown</div>
              </div>
            </div>

            <div className="lp-hero-visual" data-reveal data-parallax={0.09} style={{ transitionDelay: '200ms' }} aria-hidden="true">
              <div className="lp-visual-glow" />
              <div className="lp-orbit" />
              <div className="lp-orbit lp-orbit--inner" />
              <div className="lp-doc-card lp-doc-card--back" />
              <div className="lp-doc-card" />
              <span className="lp-visual-caption">Est. MMXXVI</span>
            </div>
          </div>
        </section>

        {/* 宣言 */}
        <section className="lp-statement">
          <GhostWord word="Write" speed={0.1} style={{ left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }} />
          <div className="lp-container">
            <blockquote className="lp-display lp-statement-quote" data-reveal data-parallax={0.04}>
              “A ferramenta deve desaparecer,
              <br />
              ficando só você e <em>o texto</em>.”
            </blockquote>
            <p className="lp-statement-note" data-reveal style={{ transitionDelay: '120ms' }}>O credo de design do Doco</p>
          </div>
        </section>

        {/* 特性 */}
        <section className="lp-section" id="features">
          <GhostWord word="Archive" speed={0.08} style={{ right: '-4%', top: '2%' }} />
          <div className="lp-container">
            <div className="lp-section-head" data-parallax={0.03}>
              <div>
                <span className="lp-eyebrow" data-reveal>Capabilities</span>
                <h2 className="lp-display lp-section-title" data-reveal style={{ transitionDelay: '80ms' }}>
                  Um escritório <em>completo</em>
                </h2>
              </div>
              <p className="lp-section-aside" data-reveal style={{ transitionDelay: '160ms' }}>
                Da ideia ao texto final, da nota pessoal à base de conhecimento da equipe — cada peça foi lapidada para a escrita longa.
              </p>
            </div>
            <div>
              {FEATURES.map((feature, i) => (
                <a
                  className="lp-feature-row"
                  key={feature.index}
                  href={feature.login ? '#login' : feature.href}
                  onClick={feature.login ? (event) => {
                    event.preventDefault()
                    if (user) navigate('/app')
                    else setLoginOpen(true)
                  } : undefined}
                  data-reveal
                  style={{ transitionDelay: `${i * 80}ms` }}
                >
                  <span className="lp-feature-index">{feature.index}</span>
                  <div className="lp-feature-name">
                    <h3>{feature.title}</h3>
                    <p>{feature.desc}</p>
                  </div>
                  <span className="lp-feature-arrow"><ArrowUpRight size={15} /></span>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* 图表与代码 */}
        <section className="lp-section" id="create">
          <GhostWord word="Draft" speed={0.08} style={{ left: '-3%', bottom: '4%' }} />
          <div className="lp-container lp-editorial">
            <div data-parallax={0.03}>
              <span className="lp-eyebrow" data-reveal>Expression</span>
              <h2 className="lp-display lp-section-title" data-reveal style={{ transitionDelay: '80ms' }}>
                Diagramas e código,<br />na ponta <em>dos dedos</em>
              </h2>
              <ul className="lp-editorial-list">
                <li data-reveal style={{ transitionDelay: '140ms' }}>Bloco Mermaid vira diagrama num clique: fluxogramas e diagramas de sequência à mão</li>
                <li data-reveal style={{ transitionDelay: '220ms' }}>Suporte nativo a diagramas de arquitetura PlantUML: documentos de design com texto e imagem</li>
                <li data-reveal style={{ transitionDelay: '300ms' }}>Realce de sintaxe nos blocos de código: escrita técnica sem sair do editor</li>
              </ul>
            </div>
            <CodeDiagramMedia parallax={0.09} />
          </div>
        </section>

        {/* 协同（深色） */}
        <section className="lp-section lp-dark" id="sync">
          <GhostWord word="Sync" speed={-0.07} style={{ left: '-2%', bottom: '4%' }} />
          <div className="lp-container">
            <span className="lp-eyebrow" data-reveal>Synchronisation</span>
            <h2 className="lp-display lp-section-title" data-reveal data-parallax={0.03} style={{ transitionDelay: '80ms' }}>
              Sincronização entre dispositivos,<br />natural como <em>respirar</em>
            </h2>
            <div className="lp-steps">
              {STEPS.map((step, i) => (
                <div className="lp-step" key={step.index} data-reveal data-parallax={0.05} style={{ transitionDelay: `${i * 110}ms` }}>
                  <span className="lp-step-index">{step.index}</span>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </div>
              ))}
            </div>
            <div style={{ marginTop: '4.5rem' }}>
              <ProductMedia
                src={syncAbstractImage}
                alt="Três folhas ligadas por uma faixa cor de terracota, representando o mesmo conteúdo sincronizado entre dispositivos"
                label="A sincronização acontece sem você ver"
                parallax={0.1}
              />
            </div>
          </div>
        </section>

        {/* 导入导出 */}
        <section className="lp-section lp-section--stone" id="io">
          <GhostWord word="Flow" speed={0.08} style={{ right: '-3%', top: '4%' }} />
          <div className="lp-container">
            <div className="lp-section-head" data-parallax={0.03}>
              <div>
                <span className="lp-eyebrow" data-reveal>Import &amp; Export</span>
                <h2 className="lp-display lp-section-title" data-reveal style={{ transitionDelay: '80ms' }}>
                  Livre para <em>importar e exportar</em>
                </h2>
              </div>
              <p className="lp-section-aside" data-reveal style={{ transitionDelay: '160ms' }}>
                Entrar sem barreiras, sair sem amarras — os documentos existem em formato aberto, livres para ir e vir.
              </p>
            </div>
            <div className="lp-io-grid">
              <div className="lp-io-card" data-reveal data-parallax={0.04}>
                <div className="lp-io-card-head"><FileUp size={14} /> Importar</div>
                <ul>
                  <li data-reveal style={{ transitionDelay: '80ms' }}><FileCode size={15} /><span>Markdown</span><em>.md: é só arrastar</em></li>
                  <li data-reveal style={{ transitionDelay: '160ms' }}><FileType size={15} /><span>Word</span><em>.docx: mantém a formatação</em></li>
                  <li data-reveal style={{ transitionDelay: '240ms' }}><FileText size={15} /><span>PDF</span><em>Extrai o texto para rascunho</em></li>
                </ul>
              </div>
              <div className="lp-io-card" data-reveal data-parallax={0.06} style={{ transitionDelay: '120ms' }}>
                <div className="lp-io-card-head"><FileDown size={14} /> Exportar</div>
                <ul>
                  <li data-reveal style={{ transitionDelay: '200ms' }}><FileCode size={15} /><span>Markdown</span><em>Exportação de um documento na hora</em></li>
                  <li data-reveal style={{ transitionDelay: '280ms' }}><FileArchive size={15} /><span>ZIP</span><em>Base inteira ou pasta em pacote</em></li>
                  <li data-reveal style={{ transitionDelay: '360ms' }}><Newspaper size={15} /><span>HTML</span><em>Estilos inline, é só colar</em></li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 数据 */}
        <section className="lp-section" id="data">
          <GhostWord word="Data" speed={0.08} style={{ right: '-3%', bottom: '6%' }} />
          <div className="lp-container lp-editorial">
            <div data-parallax={0.03}>
              <span className="lp-eyebrow" data-reveal>Data Ownership</span>
              <h2 className="lp-display lp-section-title" data-reveal style={{ transitionDelay: '80ms' }}>
                Seus dados,<br />sempre <em>seus</em>
              </h2>
              <ul className="lp-editorial-list">
                <li data-reveal style={{ transitionDelay: '140ms' }}>Documentos guardados primeiro localmente; o servidor é só sua ponta de sincronização e backup</li>
                <li data-reveal style={{ transitionDelay: '220ms' }}>Exporte um documento em Markdown ou a base inteira em ZIP, leve quando quiser</li>
                <li data-reveal style={{ transitionDelay: '300ms' }}>API REST aberta: leia e escreva cada documento por script</li>
              </ul>
              <div data-reveal style={{ transitionDelay: '380ms', marginTop: '2.4rem' }}>
                <a className="lp-button lp-button--ghost" href="/api-docs" target="_blank" rel="noreferrer">
                  Ver documentação da API <ArrowUpRight size={14} />
                </a>
              </div>
            </div>
            <ProductMedia
              src={productEditorImage}
              alt="Interface do Doco: à esquerda a árvore da base de conhecimento, à direita um documento com lista de tarefas e fluxograma da ideia à publicação"
              label="Interface real · documentos, base de conhecimento e recursos abertos"
              parallax={0.09}
            />
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container">
          <div className="lp-footer-top">
            <p className="lp-footer-slogan" style={{ margin: 0 }}>Escrever merece ser levado a sério.</p>
            <div className="lp-footer-links">
              <a href="#features">Recursos</a>
              <a href="#sync">Colaboração</a>
              <a href="#data">Dados</a>
              <a href="/api-docs" target="_blank" rel="noreferrer">Documentação da API</a>
            </div>
          </div>
          <div className="lp-footer-bottom">
            <span>© MMXXVI Doco</span>
            <span>Sincronização em tempo real · Texto formatado · Dados locais primeiro</span>
          </div>
        </div>
      </footer>

      {loginOpen && createPortal(
        <div className="lp-login-overlay" onClick={() => setLoginOpen(false)}>
          <div
            className="lp-login-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Entrar no Doco"
            onClick={(event) => event.stopPropagation()}
          >
            <button type="button" className="lp-login-close" onClick={() => setLoginOpen(false)} aria-label="Fechar">
              <X size={16} />
            </button>
            <LoginPanel />
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}
