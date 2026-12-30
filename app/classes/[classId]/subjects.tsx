import { useState } from 'react'
import { server } from '../../../src/api'
import type { SchoolClass, Subject } from '../../../src/api/models'
import { useAction, useLoad } from '../../../src/data'
import { Check, Note, Page, Show } from '../../../src/kit'
import { useClass } from '../../../src/school-class'
import { Button, P, Soft } from '../../../src/ui'

/** The head chooses what a class does. The Excel templates and the score pages follow it. */
export default function ClassSubjects() {
  const { classes, found, name } = useClass()
  const subjects = useLoad<Subject[]>('/subjects')
  return (
    <Page title={`Subjects of ${name}`} roles={['Head']}>
      <Show from={classes}>{() => (
        <Show from={subjects}>{(all) => (!found ? <P>This class was not found.</P>
          : !all.length ? <P>The school has no subjects yet. Add them on the Subjects page.</P>
            : <Form found={found} all={all} reload={classes.reload} />)}</Show>
      )}</Show>
    </Page>
  )
}

function Form({ found, all, reload }: { found: SchoolClass; all: Subject[]; reload: () => Promise<void> }) {
  const [ids, setIds] = useState(() => (found.subjects.length ? found.subjects : all).map((x) => x.id))
  const act = useAction()
  const save = () => {
    if (!ids.length) return act.fail('Choose at least one subject.')
    void act.run(async () => {
      await server.put(`/classes/${found.id}/subjects`, { subjectIds: ids })
      await reload()
    }, 'The subjects were saved.')
  }
  return (
    <>
      <P>Tick the subjects this class does. The Excel templates have one sheet for each.</P>
      {found.subjects.length ? null : <Soft>Nothing is chosen yet, so this class does every subject.</Soft>}
      {all.map((x) => <Check key={x.id} label={x.name} value={ids.includes(x.id)} onChange={(on) => setIds(on ? [...ids, x.id] : ids.filter((id) => id !== x.id))} />)}
      <Note of={act} />
      <Button label={act.busy ? 'Saving…' : 'Save subjects'} disabled={act.busy} onPress={save} />
    </>
  )
}
