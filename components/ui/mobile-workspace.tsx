'use client'
import { useId, useRef, useState, type ReactNode } from 'react'
import {
  ChevronDown,
  ChevronUp,
  ClipboardList,
  ListChecks,
  ScanText,
  TriangleAlert,
} from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs'

export type MobilePane = 'form' | 'results'
export type MobileControls = {
  view: MobilePane
  onViewChange: (view: MobilePane) => void
  assistantLabel: string
  status: string
  hasResult: boolean
  legalWarning: boolean
}

export default function MobileWorkspace({
  form,
  results,
  assistant,
  controls,
}: {
  form: ReactNode
  results: ReactNode
  assistant: ReactNode
  controls: MobileControls
}) {
  const sheet = useRef<HTMLDialogElement>(null)
  const workspace = useRef<HTMLDivElement>(null)
  const resultsTab = useRef<HTMLButtonElement>(null)
  const id = useId()
  const [expanded, setExpanded] = useState(false)
  function selectView(view: MobilePane) {
    controls.onViewChange(view)
    if (workspace.current && workspace.current.getBoundingClientRect().top < 0) {
      workspace.current.scrollIntoView({ block: 'start' })
    }
  }
  function showResults() {
    sheet.current?.close()
    selectView('results')
    requestAnimationFrame(() => {
      resultsTab.current?.focus({ preventScroll: true })
    })
  }
  return (
    <div ref={workspace} className="mobile-workspace">
      <Tabs value={controls.view} onValueChange={(view) => selectView(view as MobilePane)}>
        <TabsList aria-label="Vaiheen näkymä" className="mobile-view-tabs">
          <TabsTrigger value="form" data-tour="form-tab">
            <ClipboardList size={17} aria-hidden="true" />
            Lomake
          </TabsTrigger>
          <TabsTrigger ref={resultsTab} value="results" data-tour="results-tab">
            <ListChecks size={17} aria-hidden="true" />
            Tulokset
          </TabsTrigger>
        </TabsList>
        {controls.view === 'form' && controls.legalWarning && (
          <button className="mobile-legal-notice" onClick={showResults}>
            <TriangleAlert size={17} aria-hidden="true" /> Mahdollinen oikeudellinen este. Katso
            havainto.
          </button>
        )}
        <TabsContent
          value="form"
          forceMount
          hidden={controls.view !== 'form'}
          className="mobile-pane form-pane"
        >
          {form}
        </TabsContent>
        <TabsContent value="results" className="mobile-pane result-pane">
          {results}
        </TabsContent>
      </Tabs>
      <div className="mobile-assistant-bar">
        <button
          className="assistant-toggle"
          aria-haspopup="dialog"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => {
            sheet.current?.showModal()
            setExpanded(true)
          }}
        >
          <ScanText size={22} aria-hidden="true" />
          <span>
            <strong>
              <span className="sr-only">Avaa </span>
              {controls.assistantLabel}
            </strong>
            <small role="status">{controls.status}</small>
          </span>
          <ChevronUp size={20} aria-hidden="true" />
        </button>
        {controls.hasResult && controls.view !== 'results' && (
          <button className="dock-results" onClick={showResults}>
            Näytä tulos
          </button>
        )}
      </div>
      <dialog
        id={id}
        ref={sheet}
        className="assistant-sheet"
        aria-labelledby={id + '-title'}
        onClose={() => setExpanded(false)}
      >
        <div className="sheet-header">
          <strong id={id + '-title'}>{controls.assistantLabel}</strong>
          <button className="secondary" onClick={() => sheet.current?.close()}>
            <ChevronDown size={17} aria-hidden="true" />
            Pienennä
          </button>
        </div>
        {controls.hasResult && (
          <button className="sheet-result-link" onClick={showResults}>
            Näytä arvioinnin tulos
          </button>
        )}
        <div className="sheet-content assistant-pane">{assistant}</div>
      </dialog>
    </div>
  )
}
