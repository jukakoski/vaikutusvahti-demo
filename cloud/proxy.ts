import { NextResponse, type NextRequest } from 'next/server'
// The shared IP entry point upgrades transparently. An existing TLS reverse proxy may keep its own domain.
export function proxy(req: NextRequest) {
  const target = process.env.VV_HTTPS_ORIGIN
  if (
    target &&
    req.headers.get('x-forwarded-proto')?.split(',')[0].trim() !== 'https' &&
    req.nextUrl.protocol !== 'https:'
  ) {
    const destination = new URL(target)
    destination.pathname = req.nextUrl.pathname
    destination.search = req.nextUrl.search
    return NextResponse.redirect(destination, 307)
  }
  return NextResponse.next()
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|healthz).*)'] }
