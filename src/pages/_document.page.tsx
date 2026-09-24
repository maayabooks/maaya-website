import { Html, Head, Main, NextScript } from 'next/document'
import { site } from '../content'
import { storefrontAccentScript } from '../lib/storefront-accent'
const themeScript = `try { const saved = JSON.parse(localStorage.getItem('dog-ear-theme')); const theme = saved === 'light' ? 'light' : 'dark'; document.documentElement.dataset.theme = theme; document.documentElement.style.colorScheme = theme; } catch {}
try { if (localStorage.getItem('maaya-stationery-theme') === 'dark') document.documentElement.dataset.stationeryTheme = 'dark'; } catch {}`
export default function Document() {
  return <Html lang={site.metadata.language}><Head><meta name="theme-color" content={site.metadata.themeColor} /><script dangerouslySetInnerHTML={{ __html: themeScript + '\n' + storefrontAccentScript }} /></Head><body><Main /><NextScript /></body></Html>
}
