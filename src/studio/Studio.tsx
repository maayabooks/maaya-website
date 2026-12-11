import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react'
import { LoaderCircle, Upload } from 'lucide-react'
import { ThemeToggle } from '../components/ThemeToggle'
import { BooksWorkspace } from './BooksWorkspace'
import { JournalWorkspace } from './JournalWorkspace'
import { HeroWorkspace } from './HeroWorkspace'
import { publicPath } from '../lib/site-url'
import { StudioDrafts, type PrepareSave } from './StudioForm'
import type { Documents, StudioUpload, StudioContent } from './types'
import styles from './Studio.module.css'

export const workspaces = [
  { id: 'books', label: 'Books' },
  { id: 'journal', label: 'Journal' },
  { id: 'hero', label: 'Hero' },
] as const
export type Workspace = (typeof workspaces)[number]['id']
export type StudioTheme = 'system' | 'light' | 'dark'

const systemThemeQuery = '(prefers-color-scheme: dark)'
const systemThemeIsDark = () => window.matchMedia(systemThemeQuery).matches
const initialSystemThemeIsDark = () => false
function subscribeToSystemTheme(onChange: () => void) {
  const query = window.matchMedia(systemThemeQuery)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function workspacePath(workspace: Workspace) {
  return publicPath('/studio/' + workspace)
}

export function Studio({ workspace, initialTheme = 'system' }: { workspace: Workspace; initialTheme?: StudioTheme }) {
  const [journalEntry, setJournalEntry] = useState<string | null>(null)
  const [theme, setTheme] = useState(initialTheme)
  const prefersDark = useSyncExternalStore(subscribeToSystemTheme, systemThemeIsDark, initialSystemThemeIsDark)
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark)
  const [data, setData] = useState<StudioContent>()
  const currentData = useRef<StudioContent | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)
  const [publishing, setPublishing] = useState(false)
  const publishInProgress = useRef(false)
  const [status, setStatus] = useState('')
  const [unpublished, setUnpublished] = useState(0)
  const [confirmExit, setConfirmExit] = useState(false)
  const [finished, setFinished] = useState(false)
  const [editorVersion, setEditorVersion] = useState(0)
  const exitDialog = useRef<HTMLDialogElement>(null)
  const drafts = useRef(new Map<string, PrepareSave>())
  const bypassUnload = useRef(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const [pending, setPending] = useState<{ action: (discarded?: boolean) => void; formId?: string } | null>(null)
  const api = publicPath('/api/studio')
  const publishApi = api + '/publish'
  const title = workspaces.find(item => item.id === workspace)?.label

  useEffect(() => {
    const request = new AbortController()
    fetch(api, { signal: request.signal }).then(async response => {
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Studio could not load the content files.')
      currentData.current = result
      setData(result)
      setUnpublished(result.unpublished ?? 0)
    }).catch(error => { if (!request.signal.aborted) setStatus(error.message) })
    return () => request.abort()
  }, [api, workspace])

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (bypassUnload.current || (!drafts.current.size && !saving.current && !publishInProgress.current && !unpublished)) return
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
  }, [unpublished])

  useEffect(() => {
    if (pending && !dialog.current?.open) dialog.current?.showModal()
  }, [pending])

  useEffect(() => {
    if (confirmExit) exitDialog.current?.showModal()
    else exitDialog.current?.close()
  }, [confirmExit])

  const track = useCallback((id: string, prepare: PrepareSave | null) => {
    if (prepare) drafts.current.set(id, prepare)
    else drafts.current.delete(id)
  }, [])

  function guard(action: (discarded?: boolean) => void, formId?: string) {
    if (saving.current || publishInProgress.current) return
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
    if (choice === 'discard') {
      const ids = pending.formId ? [pending.formId] : [...drafts.current.keys()]
      for (const id of ids) {
        drafts.current.get(id)?.discard?.()
        drafts.current.delete(id)
      }
    }
    pending.action(choice === 'discard')
  }

  async function save<Key extends keyof Documents>(name: Key, update: Documents[Key] | ((current: Documents[Key]) => Documents[Key]), upload?: StudioUpload[]) {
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
      setUnpublished(result.unpublished ?? 0)
      setStatus(result.snapshotUpdated ? 'Saved on this computer.' : 'Saved on this computer. The storefront preview may need a reload.')
      return true
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not save this change.')
      return false
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  async function publish() {
    if (saving.current || publishInProgress.current) return false
    if (drafts.current.size) {
      setStatus('Save or discard your current edits before publishing.')
      return false
    }
    publishInProgress.current = true
    setPublishing(true)
    try {
      setStatus('Publishing saved changes…')
      setStatus(await requestPublish(publishApi))
      setUnpublished(0)
      return true
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not publish. Your saved content is still local.')
      return false
    } finally {
      publishInProgress.current = false
      setPublishing(false)
    }
  }

  function finishEditing() {
    setConfirmExit(false)
    bypassUnload.current = true
    setFinished(true)
  }

  return <div className={styles.studio} data-studio-theme={theme}>
    <header className={styles.header}>
      <a className={styles.homeLink} href={workspacePath('journal')} onClick={follow}>Maaya Studio</a>
      <nav aria-label="Studio workspaces">
        {workspaces.map(item => <a key={item.id} href={workspacePath(item.id)} onClick={follow} aria-current={workspace === item.id ? 'page' : undefined}>{item.label}</a>)}
      </nav>
      <div className={styles.headerActions}>
        <button type="button" className={styles.saveButton + ' ' + styles.publishButton}
          disabled={!data || !unpublished || busy || publishing || finished} onClick={() => void publish()}>
          <Upload size={16} aria-hidden="true" />
          Publish
        </button>
        <button type="button" disabled={!data || busy || publishing || finished}
          onClick={() => guard(discarded => {
            if (discarded) setEditorVersion(version => version + 1)
            setConfirmExit(true)
          })}>Finish editing</button>
        <ThemeToggle className={styles.themeToggle} theme={isDark ? 'dark' : 'light'}
          label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          onToggle={() => {
            const preference = isDark ? 'light' : 'dark'
            setTheme(preference)
            document.cookie = 'maayaStudioTheme=' + preference + '; Path=' + publicPath('/studio') + '; Max-Age=31536000; SameSite=Lax'
          }} />
      </div>
    </header>
    <main className={styles.content} data-awaiting-content={!data || undefined}>
    {finished ? <p className={styles.contentState} role="status">You can close this tab. Saved changes will be here when you return.</p> : !data ? (
      status ? <p className={styles.contentState} role="alert">{status}</p>
        : <div className={styles.contentState} role="status"><LoaderCircle className={styles.loadingIcon} size={28} aria-hidden="true" /><span>Loading content…</span></div>
    ) : <>
      {workspace === 'journal' && journalEntry === null && <h1>{title}</h1>}
      <p className={styles.status} role="status">{status}</p>
      {unpublished > 0 && <p className={styles.hint}>{unpublished === 1 ? '1 saved change' : unpublished + ' saved changes'} waiting to publish.</p>}
    </>}
    {data && !finished && <StudioDrafts.Provider value={{ track, guard, has: id => drafts.current.has(id) }}>
      <fieldset key={editorVersion} className={styles.workspace} disabled={busy || publishing}>
        <legend className={styles.visuallyHidden}>{title} workspace</legend>
        {workspace === 'books' && <BooksWorkspace catalogue={data.catalog.document} save={(document, upload) => save('catalog', document, upload)} />}
        {workspace === 'journal' && <JournalWorkspace slug={journalEntry} select={setJournalEntry} journal={data.journal.document}
          revision={data.journal.revision} feature={data.home.document.journal} save={(document, upload) => save('journal', document, upload)}
          saveFeature={article => save('home', home => ({
            ...home, journal: {
              ...home.journal, featuredArticleSlug: article.slug, titleLine: article.title,
              emphasis: '', description: [article.intro],
            },
          }))} />}
        {workspace === 'hero' && <HeroWorkspace catalogue={data.catalog.document} home={data.home.document} revision={data.home.revision} save={(document, upload) => save('home', document, upload)} />}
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
    <dialog ref={exitDialog} className={styles.dialog} aria-labelledby="studio-finish-title" onCancel={event => {
      event.preventDefault()
      if (!publishing) setConfirmExit(false)
    }}>
      <h2 id="studio-finish-title">Finish editing</h2>
      <p>{unpublished ? 'You have saved changes waiting to publish.' : 'Your work is saved.'}</p>
      {confirmExit && status && <p role="status">{status}</p>}
      <div className={styles.actions}>
        <button type="button" disabled={publishing} onClick={() => setConfirmExit(false)}>Keep editing</button>
        <button type="button" disabled={publishing} onClick={finishEditing}>{unpublished ? 'Close and keep saved changes' : 'Close Studio'}</button>
        {!!unpublished && <button type="button" className={styles.saveButton} disabled={publishing} onClick={async () => {
          if (await publish()) finishEditing()
        }}>Publish and close</button>}
      </div>
    </dialog>
    </main>
  </div>
}

async function requestPublish(api: string) {
  const response = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' } })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error ?? 'Could not publish. Your saved content is still local.')
  return String(result.message)
}
