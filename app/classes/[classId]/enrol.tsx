import { useState } from 'react'
import { server } from '../../../src/api'
import type { Student, UnplacedStudent } from '../../../src/api/models'
import { useAction, useLoad } from '../../../src/data'
import { Check, Note, Page, Show } from '../../../src/kit'
import { useClass } from '../../../src/school-class'
import { fullName } from '../../../src/scores'
import { useWho } from '../../../src/session'
import { Button, Field, P, Soft } from '../../../src/ui'

/** The head can move any pupil. The class teacher picks only from pupils who have no class yet. */
export default function Enrol() {
  const { classId, classes, leads, name } = useClass()
  const who = useWho()
  return (
    <Page title={`Put pupils in ${name}`} roles={['Head', 'Teacher']}>
      <Show from={classes}>{() => (who.head ? <Move classId={classId} name={name} />
        : leads ? <Pick classId={classId} name={name} /> : <P>Only the class teacher or the head can do this.</P>)}</Show>
    </Page>
  )
}

function Move({ classId, name }: { classId: string; name: string }) {
  const [search, setSearch] = useState('')
  const pupils = useLoad<Student[]>(`/students?search=${encodeURIComponent(search)}`)
  const chosen = useChosen(classId, name, pupils.reload)
  return (
    <>
      <P>This is for the current term. A pupil who is in another class moves to this one.</P>
      <Search onSearch={setSearch} />
      <Show from={pupils}>{(list) => {
        const others = list.filter((p) => p.status === 'Active' && p.classId !== classId)
        return (
          <>
            {others.length === 0 ? <P>No other pupils found. New pupils are added by the class teacher.</P> : null}
            {list.length === 50 ? <Soft>Only the first 50 are shown. Search to find others.</Soft> : null}
            <ChooseAll label="without a class" pupils={others.filter((p) => !p.classId)} chosen={chosen} />
            {others.map((p) => <Row key={p.id} pupil={p} detail={p.className ?? 'no class this term'} chosen={chosen} />)}
          </>
        )
      }}</Show>
      <Save name={name} chosen={chosen} />
    </>
  )
}

function Pick({ classId, name }: { classId: string; name: string }) {
  const [search, setSearch] = useState('')
  const pupils = useLoad<UnplacedStudent[]>(`/classes/${classId}/unplaced-students?search=${encodeURIComponent(search)}`)
  const chosen = useChosen(classId, name, pupils.reload)
  return (
    <>
      <P>These pupils have no class this term yet. Choose the ones who are in your class. To get a pupil from another class, ask the head.</P>
      <Search onSearch={setSearch} />
      <Show from={pupils}>{(list) => {
        const before = [...new Set(list.map((p) => p.lastClassName))].filter((last) => last !== null)
        return (
          <>
            {list.length === 0 ? <P>No pupils without a class were found.</P> : null}
            {list.length === 200 ? <Soft>Only the first 200 are shown. Search to find others.</Soft> : null}
            {before.map((last) => <ChooseAll key={last} label={`who were in ${last}`} pupils={list.filter((p) => p.lastClassName === last)} chosen={chosen} />)}
            {list.map((p) => <Row key={p.id} pupil={p} detail={p.lastClassName ? `was in ${p.lastClassName}` : 'no class before'} chosen={chosen} />)}
          </>
        )
      }}</Show>
      <Save name={name} chosen={chosen} />
    </>
  )
}

type Chosen = ReturnType<typeof useChosen>

function useChosen(classId: string, name: string, reload: () => Promise<void>) {
  const [ids, setIds] = useState<string[]>([])
  const act = useAction()
  const save = () => act.run(async () => {
    await server.post(`/classes/${classId}/enrolments`, { studentIds: ids })
    setIds([])
    await reload()
  }, `Saved. They are now in ${name}.`)
  return { ids, setIds, act, save }
}

function Search({ onSearch }: { onSearch: (text: string) => void }) {
  const [text, setText] = useState('')
  return (
    <>
      <Field label="Name or admission number" value={text} onChangeText={setText} maxLength={100} returnKeyType="search" onSubmitEditing={() => onSearch(text.trim())} />
      <Button quiet label="Search" onPress={() => onSearch(text.trim())} />
    </>
  )
}

function ChooseAll({ label, pupils, chosen: { ids, setIds } }: { label: string; pupils: { id: string }[]; chosen: Chosen }) {
  const left = pupils.filter((p) => !ids.includes(p.id))
  return left.length > 1 ? <Button quiet label={`Choose all ${left.length} ${label}`} onPress={() => setIds([...ids, ...left.map((p) => p.id)])} /> : null
}

function Row({ pupil, detail, chosen: { ids, setIds } }: { pupil: { id: string; admissionNo: string; firstName: string; lastName: string }; detail: string; chosen: Chosen }) {
  return (
    <Check label={`${fullName(pupil)} (${pupil.admissionNo}), ${detail}`} value={ids.includes(pupil.id)}
      onChange={(on) => setIds(on ? [...ids, pupil.id] : ids.filter((id) => id !== pupil.id))} />
  )
}

function Save({ name, chosen: { ids, act, save } }: { name: string; chosen: Chosen }) {
  return (
    <>
      <Note of={act} />
      {ids.length > 200 ? <Soft>Choose up to 200 at a time.</Soft> : null}
      <Button label={act.busy ? 'Saving…' : `Put ${ids.length} in ${name}`} disabled={act.busy || !ids.length || ids.length > 200} onPress={() => void save()} />
    </>
  )
}
