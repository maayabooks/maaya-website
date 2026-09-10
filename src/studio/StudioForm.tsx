import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'

export type PrepareSave = () => (() => Promise<boolean>) | null
export const StudioDrafts = createContext<{
  track: (id: string, prepare: PrepareSave | null) => void
  guard: (action: () => void, formId?: string) => void
  has: (id: string) => boolean
} | null>(null)

export function useStudioDrafts() {
  const drafts = useContext(StudioDrafts)
  if (!drafts) throw new Error('Studio forms require a draft provider.')
  return drafts
}

function snapshot(data: FormData) {
  return JSON.stringify([...data.entries()].map(([name, value]) => [name, typeof value === 'string' ? value : [value.name, value.size, value.type, value.name ? value.lastModified : 0]]))
}

export function StudioForm({ id, save, onDraft, children }: {
  id: string
  save: (data: FormData) => Promise<boolean>
  onDraft?: (data: FormData) => void
  children: ReactNode
}) {
  const { track } = useStudioDrafts()
  const form = useRef<HTMLFormElement>(null)
  const initial = useRef('')
  const latestSave = useRef(save)

  useEffect(() => { latestSave.current = save }, [save])
  useEffect(() => {
    if (form.current) initial.current = snapshot(new FormData(form.current))
    return () => track(id, null)
  }, [id, track])

  function prepareSave() {
    const element = form.current
    if (!element?.reportValidity()) return null
    const data = new FormData(element)
    return async () => {
      if (!await latestSave.current(data)) return false
      initial.current = snapshot(data)
      track(id, null)
      return true
    }
  }

  return <form ref={form} onChange={event => {
    const element = event.currentTarget
    queueMicrotask(() => {
      if (form.current !== element) return
      const data = new FormData(element)
      const changed = snapshot(data) !== initial.current
      track(id, changed ? prepareSave : null)
      onDraft?.(data)
    })
  }} onSubmit={event => {
    event.preventDefault()
    void prepareSave()?.()
  }}>{children}</form>
}
