import { participantFinding } from '../src/review'
import { FieldHelp, HelpProvider } from './field-help'
import { Minus, Plus } from 'lucide-react'
import { fields, groups, supplied, type Idea, type Key } from '../src/case'
const types = { text: 'Teksti', list: 'Lista', boolean: 'Totuusarvo' }
export default function Editor({
  idea,
  onChange,
}: {
  idea: Idea
  onChange: (key: Key, value: Idea[Key]) => void
}) {
  const participant = participantFinding(idea, 'intake')
  return (
    <HelpProvider delayDuration={250}>
      {groups.map((title, g) => {
        const members = fields.filter((f) => f[3] === g)
        return (
          <details open key={title} className="group">
            <summary>
              <span>{title}</span>
              <small>
                {members.filter((f) => supplied(idea[f[0]])).length} / {members.length}
              </small>
            </summary>
            <div className="group-body">
              {members.map(([key, label, type]) => {
                const value = idea[key],
                  caption = (
                    <>
                      <strong>{label}</strong> <small>{types[type]}</small>
                    </>
                  )
                const heading = (
                  <span className="field-caption">
                    {type === 'text' ? (
                      <label htmlFor={key}>{caption}</label>
                    ) : (
                      <span id={key + '-caption'}>{caption}</span>
                    )}
                    <FieldHelp field={key} label={label} />
                  </span>
                )
                if (type === 'boolean')
                  return (
                    <fieldset
                      key={key}
                      className="field"
                      aria-labelledby={key + '-caption'}
                      aria-describedby={
                        key === 'vulnerable_data_subjects' && participant
                          ? 'participant-note'
                          : undefined
                      }
                    >
                      <legend>{heading}</legend>
                      <div className="segments">
                        {[
                          [undefined, 'Ei annettu'],
                          [true, 'Kyllä'],
                          [false, 'Ei'],
                        ].map(([v, t]) => (
                          <label key={String(t)}>
                            <input
                              type="radio"
                              name={key}
                              value={v === undefined ? 'unset' : String(v)}
                              checked={value === v}
                              onChange={() => onChange(key, v as boolean | undefined)}
                            />
                            <span>{t}</span>
                          </label>
                        ))}
                      </div>
                      {key === 'vulnerable_data_subjects' && participant && (
                        <p id="participant-note" className="participant-note">
                          <strong>
                            {participant.kind === 'Ristiriita'
                              ? 'Tarkista ristiriita'
                              : participant.kind === 'Puuttuva tieto'
                                ? 'Täydennä valinta'
                                : 'Huomio arvioinnissa'}
                          </strong>
                          {' · '}
                          {participant.id === 'vulnerable-group'
                            ? participant.title
                            : participant.detail + ' ' + participant.task}
                        </p>
                      )}
                    </fieldset>
                  )
                if (type === 'list') {
                  const values = Array.isArray(value) ? value : []
                  return (
                    <fieldset className="field" key={key} aria-labelledby={key + '-caption'}>
                      <legend>{heading}</legend>
                      {values.map((text, i) => (
                        <div className="list-row" key={i}>
                          <input
                            aria-label={label + ' ' + (i + 1)}
                            name={key}
                            maxLength={4000}
                            value={text}
                            onChange={(e) =>
                              onChange(
                                key,
                                values.map((v, j) => (i === j ? e.target.value : v)),
                              )
                            }
                          />
                          <button
                            className="icon-button"
                            aria-label={'Poista ' + label + ' ' + (i + 1)}
                            onClick={() =>
                              onChange(
                                key,
                                values.filter((_, j) => i !== j),
                              )
                            }
                          >
                            <Minus size={16} />
                          </button>
                        </div>
                      ))}
                      <button
                        className="add"
                        disabled={values.length >= 60}
                        onClick={() => onChange(key, [...values, ''])}
                      >
                        <Plus size={14} /> Lisää rivi{' '}
                        <span className="sr-only">kenttään {label}</span>
                      </button>
                    </fieldset>
                  )
                }
                return (
                  <div className="field" key={key}>
                    {heading}
                    {['purpose', 'retention'].includes(key) ? (
                      <textarea
                        id={key}
                        rows={3}
                        maxLength={4000}
                        value={String(value ?? '')}
                        onChange={(e) => onChange(key, e.target.value)}
                      />
                    ) : (
                      <input
                        id={key}
                        maxLength={4000}
                        value={String(value ?? '')}
                        onChange={(e) => onChange(key, e.target.value)}
                      />
                    )}
                  </div>
                )
              })}
            </div>
          </details>
        )
      })}
    </HelpProvider>
  )
}
