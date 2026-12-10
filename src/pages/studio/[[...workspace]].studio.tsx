import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import { Studio, workspaces, type StudioTheme, type Workspace } from '../../studio/Studio'

export const getServerSideProps: GetServerSideProps<{ workspace: Workspace; theme: StudioTheme }> = async ({ req, res, params }) => {
  if (process.env.NODE_ENV !== 'development' || process.env.MAAYA_STUDIO !== '1' || req.headers.host !== '127.0.0.1:3012') {
    return { notFound: true }
  }
  const parts = params?.workspace ?? []
  if (!parts.length) return { redirect: { destination: '/studio/journal', permanent: false } }
  const workspace = workspaces.find(item => item.id === parts[0])
  if (parts.length > 1 || !workspace) return { notFound: true }
  res.setHeader('X-Robots-Tag', 'noindex, nofollow')
  const preference = req.cookies.maayaStudioTheme ?? req.cookies.marginStudioTheme
  const theme = preference === 'dark' || preference === 'light' ? preference : 'system'
  return { props: { workspace: workspace.id, theme } }
}

export default function StudioPage({ workspace, theme }: { workspace: Workspace; theme: StudioTheme }) {
  const title = workspaces.find(item => item.id === workspace)?.label
  return <>
    <Head><title>{title ? title + ' | Maaya Studio' : 'Maaya Studio'}</title></Head>
    <Studio workspace={workspace} initialTheme={theme} />
  </>
}
