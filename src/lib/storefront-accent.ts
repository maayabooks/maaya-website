export const storefrontPalettes = ['midnight', 'ochre', 'olive', 'forest', 'ink'] as const
export type StorefrontPalette = (typeof storefrontPalettes)[number]
const storageKey = 'maaya-storefront-palette'

export const storefrontAccentScript = `try {
  const palette = sessionStorage.getItem(${JSON.stringify(storageKey)}) ?? sessionStorage.getItem('margin-storefront-palette');
  if (${JSON.stringify(storefrontPalettes)}.includes(palette)) document.documentElement.dataset.storefrontPalette = palette;
} catch {}`

export function rememberStorefrontAccent(palette: StorefrontPalette) {
  document.documentElement.dataset.storefrontPalette = palette
  try { sessionStorage.setItem(storageKey, palette) } catch { /* The active document still carries the accent. */ }
}
