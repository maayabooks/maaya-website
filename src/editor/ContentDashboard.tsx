import { ArrowUpRight, BookOpen, IndianRupee, LayoutTemplate, NotebookPen } from 'lucide-react'

export function ContentDashboard({ disabled, onHomepage, onJournal, onReadingList, onBookPrices }: {
  disabled: boolean
  onHomepage: () => void; onJournal: () => void; onReadingList: () => void; onBookPrices: () => void
}) {
  const actions = [
    { title: 'Homepage', note: 'Edit the first page visitors see.', detail: 'Hero scenes, best sellers and journal', icon: LayoutTemplate, action: onHomepage, tone: 'sage' },
    { title: 'Book prices', note: 'Set a selling price for a book.', detail: 'Add, update or remove prices', icon: IndianRupee, action: onBookPrices, tone: 'clay' },
    { title: 'New journal', note: 'Give your next story a home.', detail: 'Write an article with a live page preview', icon: NotebookPen, action: onJournal, tone: 'clay' },
    { title: 'New reading list', note: 'Bring a collection of books together.', detail: 'Choose books, arrange their order & preview', icon: BookOpen, action: onReadingList, tone: 'sage' },
  ]
  return <main className="content-dashboard" aria-labelledby="content-dashboard-title">
    <div className="content-dashboard-inner">
      <div className="content-dashboard-intro"><span>YOUR BOOKSHOP · CONTENT STUDIO</span><h1 id="content-dashboard-title">What would you like<br />to curate today?</h1><p>Choose a workspace below. Save your changes locally, then publish when you’re ready.</p></div>
      <div className="content-dashboard-grid">{actions.map(({ title, note, detail, icon: Icon, action, tone }) => <button key={title} className={`content-dashboard-card tone-${tone}`} disabled={disabled} onClick={action} aria-label={title}>
        <span className="content-card-top"><Icon size={28} strokeWidth={1.5} aria-hidden="true" /></span><strong>{title}</strong><span className="content-card-note">{note}</span><span className="content-card-detail">{detail}<ArrowUpRight size={20} aria-hidden="true" /></span>
      </button>)}</div>
      <div className="content-dashboard-footnote"><span>Nothing goes live until you publish.</span><a href="/" target="_blank" rel="noopener noreferrer">View storefront <ArrowUpRight size={15} aria-hidden="true" /></a></div>
    </div>
  </main>
}
