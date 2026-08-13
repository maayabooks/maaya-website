const staticExport = process.env.STATIC_EXPORT === '1'
export default {
  reactStrictMode: true,
  distDir: staticExport ? 'out' : '.next',
  poweredByHeader: false,
  pageExtensions: ['page.tsx', ...(!staticExport ? ['server.tsx'] : [])],
  ...(staticExport ? { output: 'export', trailingSlash: true } : {}),
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
}
