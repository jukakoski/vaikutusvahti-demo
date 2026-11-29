'use client'
import { useSyncExternalStore, type ReactNode } from 'react'
import { Group, Panel, Separator } from 'react-resizable-panels'
import MobileWorkspace, { type MobileControls } from './mobile-workspace'
import { GripVertical } from 'lucide-react'

const breakpoint = '(max-width: 900px)'
function subscribe(callback: () => void) {
  const query = window.matchMedia(breakpoint)
  query.addEventListener('change', callback)
  return () => query.removeEventListener('change', callback)
}
function Handle({ name }: { name: string }) {
  return (
    <Separator className="pane-handle" aria-label={name}>
      <GripVertical aria-hidden="true" size={15} />
    </Separator>
  )
}
export function WorkspacePanels({
  stage,
  form,
  results,
  assistant,
  mobile,
}: {
  stage: string
  form: ReactNode
  results: ReactNode
  assistant: ReactNode
  mobile: MobileControls
}) {
  const compact = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(breakpoint).matches,
    () => false,
  )
  if (compact)
    return <MobileWorkspace controls={mobile} form={form} results={results} assistant={assistant} />
  return (
    <div className="workspace-frame">
      <Group className="assessment-panels" orientation="horizontal" id="desktop-panes">
        <Panel id="idea" defaultSize="34%" minSize="210px">
          <section className="pane-scroll form-pane" aria-label="Syötä lähtötiedot" tabIndex={0}>
            {form}
          </section>
        </Panel>
        <Handle name="Säädä lomakkeen ja tulosten kokoa" />
        <Panel id="assessment" defaultSize="41%" minSize="250px">
          <section
            key={stage}
            className="pane-scroll result-pane"
            aria-label="Arvioinnin tulokset"
            tabIndex={0}
          >
            {results}
          </section>
        </Panel>
        <Handle name="Säädä tulosten ja avustajan kokoa" />
        <Panel id="assistant" defaultSize="25%" minSize="210px">
          <aside
            key={stage}
            className="pane-scroll assistant-pane"
            aria-label="Vaiheen avustaja"
            tabIndex={0}
          >
            {assistant}
          </aside>
        </Panel>
      </Group>
    </div>
  )
}
