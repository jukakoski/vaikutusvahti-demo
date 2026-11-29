'use client'
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { driver, type Driver, type DriveStep } from 'driver.js'
import { CircleHelp } from 'lucide-react'
import type { Stage } from '../src/case'
import type { MobilePane } from './ui/mobile-workspace'

const steps = [
  {
    stage: 'intake',
    element: '.casebar',
    popover: {
      title: 'Valitse tapaus',
      description: 'Valitse harjoitustapaus, aloita uusi tai tuo oma synteettinen JSON-tiedosto.',
    },
  },
  {
    stage: 'intake',
    element: '.assessment-panels .form-pane .pane-title, [data-tour="form-tab"]',
    popover: {
      title: 'Täytä lähtötiedot',
      description: 'Kirjaa lomakkeelle, mitä ideasta tiedät. Voit arvioida myös keskeneräisen tapauksen.',
    },
  },
  {
    stage: 'intake',
    element: '.assessment-panels .agent-card .primary, .assistant-toggle',
    popover: {
      title: 'Arvioi lähtötiedot',
      description: 'Avustaja etsii puuttuvat tiedot ja ristiriidat. Näet havainnot Tulokset-näkymässä.',
    },
  },
  {
    stage: 'screen',
    element: '[data-tour-stage="screen"]',
    popover: {
      title: 'Seulo DPIA-tarve',
      description: 'Avustaja perustelee, viittaavatko tiedot vaikutustenarvioinnin tarpeeseen vai tarvitaanko lisää tietoa.',
    },
  },
  {
    stage: 'risk',
    element: '[data-tour-stage="risk"]',
    popover: {
      title: 'Luonnostele suojatoimet',
      description: 'Tässä vaiheessa avustaja tunnistaa ihmisiin kohdistuvia riskejä ja ehdottaa suojatoimia sekä vastuurooleja.',
    },
  },
  {
    stage: 'risk',
    element: '.assessment-panels .result-pane .pane-title, [data-tour="results-tab"]',
    popover: {
      title: 'Tarkista tulos',
      description: 'Lue havainnot ja lähteet. Kirjaa oma perustelusi ja jatkotoimi, niin voit tulostaa yhteenvedon.',
    },
  },
] satisfies (DriveStep & { stage: Stage })[]

type TourProps = {
  stage: Stage
  view: MobilePane
  onNavigate: (stage: Stage, view?: MobilePane) => void
}

export default function WorkspaceTour({ stage, view, onNavigate }: TourProps) {
  const tour = useRef<Driver | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    setReady(true)
    return () => tour.current?.destroy()
  }, [])

  function start() {
    // Commit the destination pane before Driver measures its highlight, also when going back.
    function move(active: Driver, direction: 1 | -1) {
      const index = active.getActiveIndex() ?? 0
      const next = steps[index + direction]
      if (next && next.stage !== steps[index].stage) {
        flushSync(() => onNavigate(next.stage))
      }
      if (direction === 1) active.moveNext()
      else active.movePrevious()
    }
    flushSync(() => onNavigate(steps[0].stage))
    tour.current = driver({
      popoverClass: 'workspace-guide',
      animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      duration: 180,
      stagePadding: 4,
      stageRadius: 9,
      disableActiveInteraction: true,
      showProgress: true,
      progressText: '{{current}} / {{total}}',
      prevBtnText: 'Takaisin',
      nextBtnText: 'Seuraava',
      doneBtnText: 'Valmis',
      closeBtnLabel: 'Sulje opastus',
      onNextClick: (_element, _step, { driver }) => move(driver, 1),
      onPrevClick: (_element, _step, { driver }) => move(driver, -1),
      onDestroyed: () => {
        if (!trigger.current?.isConnected) return
        onNavigate(stage, view)
        queueMicrotask(() => trigger.current?.focus())
      },
      steps,
    })
    tour.current.drive()
  }

  return (
    <button ref={trigger} type="button" className="secondary" disabled={!ready} onClick={start}>
      <CircleHelp size={17} aria-hidden="true" /> Pikaopastus
    </button>
  )
}
