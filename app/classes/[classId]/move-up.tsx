import { useState } from 'react'
import { server } from '../../../src/api'
import { classLabel, type MovedUp, type MoveUpList } from '../../../src/api/models'
import { useAction, useLoad } from '../../../src/data'
import { Card, Check, Choice, Confirm, Line, Note, Page, Show } from '../../../src/kit'
import { useClass } from '../../../src/school-class'
import { fullName } from '../../../src/scores'
import { H2, P, Soft } from '../../../src/ui'

const FINISHED = 'finished'
const pupils = (n: number) => `${n} ${n === 1 ? 'pupil' : 'pupils'}`

/** At the start of a school year, the head moves everybody who was in this class to the next one. */
export default function MoveUp() {
  const { classId, classes, name } = useClass()
  const list = useLoad<MoveUpList>(`/classes/${classId}/move-up`)
  const [to, setTo] = useState<string | null>(null)
  const [repeating, setRepeating] = useState<string[]>([])
  const [result, setResult] = useState('')
  const act = useAction()
  const others = (classes.data ?? []).filter((c) => c.id !== classId).map((c) => ({ value: c.id, label: classLabel(c) }))
  const target = others.find((c) => c.value === to)?.label

  const move = () => act.run(async () => {
    const done = await server.post<MovedUp>(`/classes/${classId}/move-up`, { toClassId: to === FINISHED ? null : to, finished: to === FINISHED, repeatingIds: repeating })
    setResult([
      done.moved ? `${pupils(done.moved)} moved to ${target}.` : '',
      done.finished ? `${pupils(done.finished)} finished school.` : '',
      done.repeating ? `${pupils(done.repeating)} repeating ${name}.` : '',
      done.skipped ? `${pupils(done.skipped)} already had a class this term and stayed there.` : '',
    ].filter(Boolean).join(' '))
    setRepeating([])
    await list.reload()
  })

  return (
    <Page title={`Move up: ${name}`} roles={['Head']}>
      <Show from={list}>{({ lastTerm, pupils: all }) => {
        const waiting = all.filter((p) => !p.newClassName)
        const placed = all.filter((p) => p.newClassName)
        const going = waiting.length - repeating.length
        return (
          <>
            <P>These pupils were in {name} at the end of last school year ({lastTerm} term). Do this for every class.</P>
            {result ? <Card><P accessibilityLiveRegion="polite" style={{ fontWeight: '700' }}>{result}</P></Card> : null}
            {waiting.length === 0 ? <P>{all.length ? 'Everybody from this class has a class now.' : 'Nobody from this class is waiting for a class.'}</P> : (
              <>
                <Choice label="They go to" value={to} from={[...others, { value: FINISHED, label: 'They have finished school' }]} onChange={setTo} />
                <H2>Who is repeating?</H2>
                <Soft>Mark only the pupils who stay in {name} for another year.</Soft>
                {waiting.map((p) => (
                  <Check key={p.id} label={`${fullName(p)} (${p.admissionNo})`} value={repeating.includes(p.id)}
                    onChange={(on) => setRepeating(on ? [...repeating, p.id] : repeating.filter((id) => id !== p.id))} />
                ))}
                <Note of={act} />
                <Confirm key={to} label={act.busy ? 'Moving…' : 'Move the class'} yes="Yes, move them" disabled={act.busy} onYes={() => void move()}
                  ready={() => { act.fail(to ? '' : 'Choose where they go.'); return !!to }}
                  question={`${to === FINISHED ? `${pupils(going)} will be marked as finished with school, and their cards stop working.` : `${pupils(going)} will move to ${target}.`} ${pupils(repeating.length)} will repeat ${name}. Old results stay as they are.`} />
              </>
            )}
            {placed.length ? <H2>Already have a class</H2> : null}
            {placed.map((p) => <Line key={p.id} title={fullName(p)} detail={p.newClassName} />)}
          </>
        )
      }}</Show>
    </Page>
  )
}
