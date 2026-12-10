import { Html, Head, Main, NextScript } from 'next/document'
import { site } from '../content'
import { storefrontAccentScript } from '../lib/storefront-accent'
import { publicPath } from '../lib/site-url'
const themeScript = `try { const saved = JSON.parse(localStorage.getItem('dog-ear-theme')); const theme = saved === 'light' ? 'light' : 'dark'; document.documentElement.dataset.theme = theme; document.documentElement.style.colorScheme = theme; } catch {}
try { if (localStorage.getItem('maaya-stationery-theme') === 'dark') document.documentElement.dataset.stationeryTheme = 'dark'; } catch {}`
export default function Document() {
  return <Html lang={site.metadata.language}>
    <Head>
      <meta name="theme-color" content={site.metadata.themeColor} />
      <link rel="icon" type="image/svg+xml" href={publicPath('/assets/logo-light.svg')} />
      <link rel="icon" type="image/svg+xml" media="(prefers-color-scheme: dark)" href={publicPath('/assets/logo-dark.svg')} />
      <script dangerouslySetInnerHTML={{ __html: themeScript + '\n' + storefrontAccentScript }} />
    </Head>
    <body><Main /><NextScript /></body>
  </Html>
}
