'use client'
import { useEffect, useRef, useState } from 'react'
import { driver, type Driver } from 'driver.js'
import { CircleHelp } from 'lucide-react'

export default function WorkspaceTour() {
  const tour = useRef<Driver | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    setReady(true)
    return () => tour.current?.destroy()
  }, [])

  function start() {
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
      onDestroyed: () => queueMicrotask(() => trigger.current?.focus()),
      steps: [
        {
          element: '.casebar',
          popover: {
            title: 'Valitse tapaus',
            description: 'Valitse harjoitustapaus, aloita uusi tai tuo oma synteettinen JSON-tiedosto.',
          },
        },
        {
          element: '.assessment-panels .form-pane .pane-title, [data-tour="form-tab"]',
          popover: {
            title: 'Täytä lähtötiedot',
            description: 'Kirjaa lomakkeelle, mitä ideasta tiedät. Voit arvioida myös keskeneräisen tapauksen.',
          },
        },
        {
          element: '.assessment-panels .agent-card .primary, .assistant-toggle',
          popover: {
            title: 'Käynnistä arvio',
            description: 'Valitse arviointivaihe välilehdistä ja käynnistä sen arvio avustajasta.',
          },
        },
        {
          element: '.assessment-panels .result-pane .pane-title, [data-tour="results-tab"]',
          popover: {
            title: 'Tarkista tulos',
            description: 'Lue havainnot ja niiden lähteet. Kirjaa oma perustelusi ja jatkotoimi, niin voit tulostaa yhteenvedon.',
          },
        },
      ],
    })
    tour.current.drive()
  }

  return (
    <button ref={trigger} type="button" className="secondary" disabled={!ready} onClick={start}>
      <CircleHelp size={17} aria-hidden="true" /> Pikaopastus
    </button>
  )
}
