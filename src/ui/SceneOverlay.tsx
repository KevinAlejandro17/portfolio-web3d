import { useEffect, useRef } from 'react'

export default function SceneOverlay({ onBack }: { onBack: () => void }) {
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => { title.current?.focus() }, [])
  return <header className="scene-header"><div><p className="eyebrow">PORTAFOLIO / VISTA GENERAL</p><h1 ref={title} tabIndex={-1}>El mundo de Kevin<span>.</span></h1></div><button className="quiet-button" onClick={onBack}>Volver al inicio <span aria-hidden="true">↗</span></button></header>
}
