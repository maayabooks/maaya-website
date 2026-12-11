import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

export type PrepareSave = (() => (() => Promise<boolean>) | null) & { discard?: () => void }
export const StudioDrafts = createContext<{
  track: (id: string, prepare: PrepareSave | null) => void
  guard: (action: (discarded?: boolean) => void, formId?: string) => void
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

type RecoveredDraft = { baseline: string; fields: [string, string][]; hasFiles: boolean }

export function StudioForm({ id, recoveryKey, save, onDraft, children }: {
  id: string
  recoveryKey?: string
  save: (data: FormData) => Promise<boolean>
  onDraft?: (data: FormData) => void
  children: ReactNode
}) {
  const { track } = useStudioDrafts()
  const form = useRef<HTMLFormElement>(null)
  const initial = useRef('')
  const latestSave = useRef(save)
  const latestDraft = useRef(onDraft)
  const [invalid, setInvalid] = useState('')
  const [recovered, setRecovered] = useState('')
  const storageKey = 'maaya-studio-draft:' + (recoveryKey ?? id)

  useEffect(() => { latestSave.current = save }, [save])
  useEffect(() => { latestDraft.current = onDraft }, [onDraft])
  useEffect(() => {
    const element = form.current
    if (!element) return
    initial.current = snapshot(new FormData(element))
    try {
      const raw = localStorage.getItem(storageKey)
      const draft: RecoveredDraft | null = raw ? JSON.parse(raw) : null
      if (draft?.baseline === initial.current) {
        for (const input of Array.from(element.elements)) {
          if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement || input instanceof HTMLSelectElement)) continue
          if (input instanceof HTMLInputElement && ['file', 'submit', 'button'].includes(input.type)) continue
          const current = draft.fields.filter(([name]) => name === input.name).map(([, value]) => value)
          if (input instanceof HTMLInputElement && ['radio', 'checkbox'].includes(input.type)) input.checked = current.includes(input.value)
          else if (current.length) input.value = current[0]
        }
        const data = new FormData(element)
        element.dispatchEvent(new Event('studio-draft-restored'))
        latestDraft.current?.(data)
        track(id, prepareSave)
        setRecovered(draft.hasFiles ? 'Draft restored. Choose your image files again before saving.' : 'Draft restored from this browser.')
      }
    } catch { /* Studio still works with browser storage disabled. */ }
    return () => track(id, null)
    // Restoring a draft must use the original form values for this editor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, storageKey, track])

  function clearRecovery() {
    try { localStorage.removeItem(storageKey) } catch { /* Browser storage is optional. */ }
    setRecovered('')
  }

  function prepareSave() {
    const element = form.current
    if (!element) return null
    for (const input of Array.from(element.elements)) {
      if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) continue
      if (!input.required || !['text', 'textarea'].includes(input.type)) continue
      input.setCustomValidity(input.value && !input.value.trim() ? 'Enter text for this field.' : '')
    }
    if (!element.reportValidity()) return null
    const data = new FormData(element)
    return async () => {
      if (!await latestSave.current(data)) return false
      initial.current = snapshot(data)
      clearRecovery()
      track(id, null)
      return true
    }
  }
  prepareSave.discard = clearRecovery

  return <form ref={form} onInvalid={event => {
    const input = event.target
    if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement || input instanceof HTMLSelectElement)) return
    input.setAttribute('aria-invalid', 'true')
    const label = input.getAttribute('aria-label') ?? input.labels?.[0]?.textContent?.trim()
    if (event.currentTarget.querySelector('[aria-invalid="true"]') === input) {
      setInvalid(label ? label + ': ' + input.validationMessage : input.validationMessage)
    }
  }} onChange={event => {
    const element = event.currentTarget
    const input = event.target
    if (input instanceof HTMLElement) input.removeAttribute('aria-invalid')
    if (input instanceof HTMLInputElement && input.type !== 'file' || input instanceof HTMLTextAreaElement) input.setCustomValidity('')
    setInvalid('')
    track(id, snapshot(new FormData(element)) !== initial.current ? prepareSave : null)
    queueMicrotask(() => {
      if (form.current !== element) return
      const data = new FormData(element)
      const changed = snapshot(data) !== initial.current
      track(id, changed ? prepareSave : null)
      try {
        if (changed) {
          const fields = [...data.entries()].filter((entry): entry is [string, string] => typeof entry[1] === 'string')
          const hasFiles = [...data.values()].some(value => typeof value !== 'string' && !!value.name)
          localStorage.setItem(storageKey, JSON.stringify({ baseline: initial.current, fields, hasFiles }))
        } else clearRecovery()
      } catch { /* Browser storage is optional. */ }
      onDraft?.(data)
    })
  }} onSubmit={event => {
    event.preventDefault()
    void prepareSave()?.()
  }}>{recovered && <p role="status">{recovered}</p>}{invalid && <p role="alert">{invalid}</p>}{children}</form>
}
