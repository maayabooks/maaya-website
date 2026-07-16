import { useEffect, useState } from 'react'
import { useReducedMotion } from 'motion/react'

export function TypewriterTitle({ text }: { text: string }) {
  const reduced = useReducedMotion()
  const [displayed, setDisplayed] = useState(text)
  useEffect(() => {
    if (reduced) return
    const timer = window.setInterval(() => {
      setDisplayed(current => {
        if (current === text) { window.clearInterval(timer); return current }
        return text.startsWith(current) ? text.slice(0, current.length + 1) : current.slice(0, -1)
      })
    }, 24)
    return () => window.clearInterval(timer)
  }, [text, reduced])
  return <><span className="visually-hidden">{text}</span><span className="typewriter-title" aria-hidden="true">{reduced ? text : displayed}<span className="typewriter-caret" /></span></>
}
