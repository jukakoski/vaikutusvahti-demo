import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import 'driver.js/dist/driver.css'
import './style.css'
export const metadata: Metadata = {
  title: 'Vaikutusvahti | Tietosuojan työpöytä',
  description: 'Epävirallinen harjoitusdemo synteettisten ideoiden vaikutustenarviointiin.',
  referrer: 'no-referrer',
}
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="fi">
      <body>{children}</body>
    </html>
  )
}
