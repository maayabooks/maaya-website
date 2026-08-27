import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import { Studio } from '../studio/Studio'

export const getServerSideProps: GetServerSideProps = async ({ req, res }) => {
  if (process.env.NODE_ENV !== 'development' || process.env.MARGIN_STUDIO !== '1' || req.headers.host !== '127.0.0.1:3012') {
    return { notFound: true }
  }
  res.setHeader('X-Robots-Tag', 'noindex, nofollow')
  return { props: {} }
}

export default function StudioPage() {
  return <>
    <Head><title>Margin Studio</title></Head>
    <Studio />
  </>
}
