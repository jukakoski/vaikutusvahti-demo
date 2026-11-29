import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { scryptSync, timingSafeEqual } from 'node:crypto'

let attempts: { count: number; until: number } = { count: 0, until: 0 }
export const { handlers, auth } = NextAuth({
  trustHost: true,
  useSecureCookies: true,
  pages: { signIn: '/kirjaudu' },
  session: { strategy: 'jwt', maxAge: 90 * 24 * 60 * 60 },
  providers: [
    Credentials({
      credentials: { password: { label: 'Salasana', type: 'password' } },
      async authorize(credentials) {
        const encoded = process.env.VV_PASSWORD_HASH
        const password = credentials.password
        if (!encoded || typeof password !== 'string' || !password || password.length > 256)
          return null
        const now = Date.now()
        if (attempts.until <= now) attempts = { count: 0, until: now + 60000 }
        if (attempts.count >= 30) return null
        const [salt, digest] = encoded.split(':')
        if (!/^[0-9a-f]{32}$/.test(salt) || !/^[0-9a-f]{64}$/.test(digest ?? '')) return null
        const actual = scryptSync(password, Buffer.from(salt, 'hex'), 32)
        if (!timingSafeEqual(actual, Buffer.from(digest, 'hex'))) {
          attempts.count++
          return null
        }
        return { id: 'demo-reviewer', name: 'Arvioija' }
      },
    }),
  ],
  logger: {
    error(error) {
      console.error('Kirjautuminen:', error.name)
    },
  },
})
