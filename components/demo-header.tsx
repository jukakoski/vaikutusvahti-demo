import Image from 'next/image'
import countyLogo from './assets/hyvinvointialue.png'

export default function DemoHeader() {
  return (
    <header className="top">
      <div className="wrap top-inner">
        <div className="demo-identity">
          <span className="brand">Vaikutusvahti</span>
          <span className="top-label">Epävirallinen harjoitusdemo</span>
        </div>
        <a className="county-logo" href="https://paijatha.fi/" target="_blank" rel="noreferrer">
          <Image src={countyLogo} alt="Päijät-Hämeen hyvinvointialue" unoptimized />
        </a>
      </div>
    </header>
  )
}
