import { useEffect, useState } from 'react'
import { BooksWorkspace } from './BooksWorkspace'
import { JournalWorkspace } from './JournalWorkspace'
import { HeroWorkspace } from './HeroWorkspace'
import { publicPath } from '../lib/site-url'
import type { Documents, StudioContent } from './types'
import styles from './Studio.module.css'

const tabs = ['Books', 'Journal', 'Hero'] as const

export function Studio() {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Books')
  const [data, setData] = useState<StudioContent>()
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const api = publicPath('/api/studio')

  useEffect(() => {
    const request = new AbortController()
    fetch(api, { signal: request.signal }).then(async response => {
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Studio could not load the content files.')
      setData(result)
    }).catch(error => { if (!request.signal.aborted) setStatus(error.message) })
    return () => request.abort()
  }, [api])

  async function save<Key extends keyof Documents>(name: Key, document: Documents[Key]) {
    if (!data || busy) return false
    setBusy(true)
    setStatus('Saving…')
    try {
      const response = await fetch(api, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, document, revision: data[name].revision }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Could not save this change.')
      setData({ ...data, [name]: { document, revision: result.revision } })
      setStatus(result.snapshotUpdated ? 'Saved to the local content repository.' : 'Saved locally. Run npm run content:prepare to refresh the storefront snapshot.')
      return true
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not save this change.')
      return false
    } finally {
      setBusy(false)
    }
  }

  return <main className={styles.studio}>
    <header className={styles.header}>
      <div><p>Margin Bookshop</p><h1>Studio</h1></div>
      <nav aria-label="Studio workspaces">
        {tabs.map(name => <button key={name} type="button" aria-pressed={tab === name} disabled={busy} onClick={() => { setTab(name); setStatus('') }}>{name}</button>)}
      </nav>
    </header>
    <p className={styles.status} role="status">{status || (!data ? 'Loading content…' : '')}</p>
    {data && <fieldset className={styles.workspace} disabled={busy}>
      <legend className={styles.visuallyHidden}>{tab} workspace</legend>
      {tab === 'Books' && <BooksWorkspace catalogue={data.catalog.document} save={document => save('catalog', document)} />}
      {tab === 'Journal' && <JournalWorkspace catalogue={data.catalog.document} journal={data.journal.document} save={document => save('journal', document)} />}
      {tab === 'Hero' && <HeroWorkspace catalogue={data.catalog.document} home={data.home.document} save={document => save('home', document)} />}
    </fieldset>}
  </main>
}
