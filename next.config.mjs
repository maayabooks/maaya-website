const staticExport = process.env.STATIC_EXPORT === '1'
const studio = process.env.MARGIN_STUDIO === '1'
export default {
  reactStrictMode: true,
  distDir: staticExport ? 'out' : studio ? '.next-studio' : '.next',
  poweredByHeader: false,
  ...(studio ? { agentRules: false } : {}),
  pageExtensions: ['page.tsx', ...(!staticExport ? ['server.tsx'] : []), ...(studio ? ['studio.tsx'] : [])],
  ...(staticExport ? { output: 'export', trailingSlash: true } : {}),
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
}
