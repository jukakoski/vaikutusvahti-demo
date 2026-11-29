const pages = process.env.VV_BUILD === 'pages'
export default {
  output: 'export',
  distDir: pages ? 'dist' : 'dist-local',
  basePath: pages ? '/vaikutusvahti-demo' : '',
  env: { NEXT_PUBLIC_EDITION: pages ? 'pages' : 'local' },
  poweredByHeader: false,
  devIndicators: false,
  turbopack: { root: import.meta.dirname },
}
