import { useState } from 'react'
import { server } from '../src/api'
import type { Term, TermName } from '../src/api/models'
import { useAction, useLoad } from '../src/data'
import { dayText, today } from '../src/dates'
import { Card, Choice, Confirm, DateField, Line, Note, Opener, options, Page, Show } from '../src/kit'
import { Button, Field, P } from '../src/ui'

export default function Terms() {
  const terms = useLoad<Term[]>('/terms')
  const act = useAction()
  const use = (term: Term) => act.run(async () => {
    await server.post(`/terms/${term.id}/make-current`)
    await terms.reload()
  }, `${term.name} term ${term.session} is now the current term. Check the teachers of each class. In a new school year, the head now moves each class up. In other terms, each class teacher picks their pupils.`)
  return (
    <Page title="Terms" roles={['Proprietor', 'Head']}>
      <Note of={act} />
      <Show from={terms}>{(list) => (
        <>
          {list.length === 0 ? <P>Add your first term, then make it the current one.</P> : null}
          {list.map((term) => {
            const dates = `${dayText(term.startsOn)} to ${dayText(term.endsOn)}`
            const title = `${term.name} term ${term.session}`
            return term.isCurrent ? <Line key={term.id} title={title} detail={dates} side="Current" /> : (
              <Card key={term.id}>
                <P style={{ fontWeight: '700' }}>{title}</P><P>{dates}</P>
                <Confirm label="Make this the current term" yes="Yes, use this term" disabled={act.busy} onYes={() => void use(term)}
                  question="The register, scores and results will move to this term. Teachers keep their classes, and you can change them after. Then each class teacher picks the pupils again, or in a new school year the head moves each class up." />
              </Card>
            )
          })}
        </>
      )}</Show>
      <Opener label="Add a term">{(close) => <TermForm onSaved={() => { close(); void terms.reload() }} />}</Opener>
    </Page>
  )
}

function TermForm({ onSaved }: { onSaved: () => void }) {
  const year = Number(today().slice(0, 4)) - (Number(today().slice(5, 7)) < 8 ? 1 : 0)
  const [session, setSession] = useState(`${year}/${year + 1}`)
  const [name, setName] = useState<TermName>('First')
  const [startsOn, setStart] = useState<string | null>(null)
  const [endsOn, setEnd] = useState<string | null>(null)
  const act = useAction()
  const save = async () => {
    if (!startsOn || !endsOn) return act.fail('Choose when the term starts and ends.')
    if (await act.run(() => server.post('/terms', { session: session.trim(), name, startsOn, endsOn }))) onSaved()
  }
  return (
    <>
      <Field label="School year" value={session} onChangeText={setSession} placeholder="2026/2027" maxLength={9} />
      <Choice label="Term" value={name} from={options('First', 'Second', 'Third')} onChange={setName} />
      <DateField label="Starts on" value={startsOn} onChange={setStart} />
      <DateField label="Ends on" value={endsOn} onChange={setEnd} />
      <Note of={act} />
      <Button label={act.busy ? 'Saving…' : 'Save term'} disabled={act.busy} onPress={() => void save()} />
    </>
  )
}
