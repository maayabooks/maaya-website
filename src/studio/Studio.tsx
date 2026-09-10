import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { BooksWorkspace } from './BooksWorkspace'
import { JournalWorkspace } from './JournalWorkspace'
import { HeroWorkspace } from './HeroWorkspace'
import { publicPath } from '../lib/site-url'
import { StudioDrafts, type PrepareSave } from './StudioForm'
import type { Documents, JournalUpload, StudioContent } from './types'
import styles from './Studio.module.css'

export const workspaces = [
  { id: 'books', label: 'Books' },
  { id: 'journal', label: 'Journal' },
  { id: 'hero', label: 'Hero' },
] as const
export type Workspace = (typeof workspaces)[number]['id']
export type StudioTheme = 'system' | 'light' | 'dark'

function workspacePath(workspace: Workspace) {
  return publicPath('/studio/' + workspace)
}

export function Studio({ workspace, initialTheme = 'system' }: { workspace: Workspace; initialTheme?: StudioTheme }) {
  const [theme, setTheme] = useState(initialTheme)
  const [data, setData] = useState<StudioContent>()
  const currentData = useRef<StudioContent | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)
  const [status, setStatus] = useState('')
  const drafts = useRef(new Map<string, PrepareSave>())
  const bypassUnload = useRef(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const [pending, setPending] = useState<{ action: () => void; formId?: string } | null>(null)
  const api = publicPath('/api/studio')
  const title = workspaces.find(item => item.id === workspace)?.label

  useEffect(() => {
    const request = new AbortController()
    fetch(api, { signal: request.signal }).then(async response => {
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Studio could not load the content files.')
      currentData.current = result
      setData(result)
    }).catch(error => { if (!request.signal.aborted) setStatus(error.message) })
    return () => request.abort()
  }, [api, workspace])

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (bypassUnload.current || (!drafts.current.size && !saving.current)) return
      event.preventDefault()
      event.returnValue = true
    }
    const pageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return
      bypassUnload.current = true
      window.location.reload()
    }
    window.addEventListener('beforeunload', beforeUnload)
    window.addEventListener('pageshow', pageShow)
    return () => {
      window.removeEventListener('beforeunload', beforeUnload)
      window.removeEventListener('pageshow', pageShow)
    }
  }, [])

  useEffect(() => {
    if (pending && !dialog.current?.open) dialog.current?.showModal()
  }, [pending])

  const track = useCallback((id: string, prepare: PrepareSave | null) => {
    if (prepare) drafts.current.set(id, prepare)
    else drafts.current.delete(id)
  }, [])

  function guard(action: () => void, formId?: string) {
    if (saving.current) return
    if (formId ? drafts.current.has(formId) : drafts.current.size) setPending({ action, formId })
    else action()
  }

  function follow(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const href = event.currentTarget.href
    if (href === window.location.href) return
    guard(() => {
      bypassUnload.current = true
      window.location.assign(href)
    })
  }

  async function resolvePending(choice: 'stay' | 'discard' | 'save') {
    dialog.current?.close()
    setPending(null)
    if (!pending || choice === 'stay') return
    if (choice === 'save') {
      const forms = pending.formId ? [drafts.current.get(pending.formId)] : [...drafts.current.values()]
      const saves = forms.map(prepare => prepare?.())
      if (saves.some(submit => !submit)) return
      for (const submit of saves) if (!await submit?.()) return
    }
    pending.action()
  }

  async function save<Key extends keyof Documents>(name: Key, update: Documents[Key] | ((current: Documents[Key]) => Documents[Key]), upload?: JournalUpload) {
    const data = currentData.current
    if (!data || saving.current) return false
    saving.current = true
    setBusy(true)
    setStatus('Saving…')
    try {
      const document = typeof update === 'function' ? update(data[name].document) : update
      const response = await fetch(api, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, document, revision: data[name].revision, upload }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Could not save this change.')
      const next = { ...data, [name]: { document: result.document ?? document, revision: result.revision } }
      currentData.current = next
      setData(next)
      setStatus(result.snapshotUpdated ? 'Saved to the local content repository.' : 'Saved locally. Run npm run content:prepare to refresh the storefront snapshot.')
      return true
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not save this change.')
      return false
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  return <div className={styles.studio} data-studio-theme={theme}>
    <header className={styles.header}>
      <a className={styles.homeLink} href={workspacePath('journal')} onClick={follow}>Margin Studio</a>
      <nav aria-label="Studio workspaces">
        {workspaces.map(item => <a key={item.id} href={workspacePath(item.id)} onClick={follow} aria-current={workspace === item.id ? 'page' : undefined}>{item.label}</a>)}
      </nav>
      <label className={styles.theme}>Theme
        <select value={theme} onChange={event => {
          const preference = event.target.value as StudioTheme
          setTheme(preference)
          document.cookie = 'marginStudioTheme=' + preference + '; Path=' + publicPath('/studio') + '; Max-Age=31536000; SameSite=Lax'
        }}>
          <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
        </select>
      </label>
    </header>
    <main className={styles.content}>
    <h1>{title}</h1>
    <p className={styles.status} role="status">{status || (!data ? 'Loading content…' : '')}</p>
    {data && <StudioDrafts.Provider value={{ track, guard, has: id => drafts.current.has(id) }}>
      <fieldset className={styles.workspace} disabled={busy}>
        <legend className={styles.visuallyHidden}>{title} workspace</legend>
        {workspace === 'books' && <BooksWorkspace catalogue={data.catalog.document} save={document => save('catalog', document)} />}
        {workspace === 'journal' && <JournalWorkspace catalogue={data.catalog.document} journal={data.journal.document} revision={data.journal.revision} feature={data.home.document.journal} save={(document, upload) => save('journal', document, upload)} />}
        {workspace === 'hero' && <HeroWorkspace catalogue={data.catalog.document} home={data.home.document} save={document => save('home', document)} />}
      </fieldset>
    </StudioDrafts.Provider>}
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="studio-unsaved-title" onCancel={event => {
      event.preventDefault()
      void resolvePending('stay')
    }}>
      <h2 id="studio-unsaved-title">Unsaved changes</h2>
      <p>Save your changes before leaving?</p>
      <div className={styles.actions}>
        <button type="button" onClick={() => void resolvePending('stay')}>Keep editing</button>
        <button type="button" onClick={() => void resolvePending('discard')}>Discard changes</button>
        <button type="button" className={styles.saveButton} onClick={() => void resolvePending('save')}>Save and continue</button>
      </div>
    </dialog>
    </main>
  </div>
}
