import { useState } from 'react'
import { server } from '../../../src/api'
import type { Student } from '../../../src/api/models'
import { useAction, useLoad } from '../../../src/data'
import { Check, Note, Page, Show } from '../../../src/kit'
import { useClass } from '../../../src/school-class'
import { fullName } from '../../../src/scores'
import { Button, Field, P, Soft } from '../../../src/ui'

export default function Enrol() {
  const { classId, name } = useClass()
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const pupils = useLoad<Student[]>(`/students?search=${encodeURIComponent(search)}`)
  const [chosen, setChosen] = useState<string[]>([])
  const act = useAction()
  const save = () => act.run(async () => {
    await server.post(`/classes/${classId}/enrolments`, { studentIds: chosen })
    setChosen([])
    await pupils.reload()
  }, `Saved. They are now in ${name}.`)

  return (
    <Page title={`Put pupils in ${name}`} roles={['Proprietor', 'Head']}>
      <P>This is for the current term. A pupil who is in another class moves to this one.</P>
      <Field label="Name or admission number" value={text} onChangeText={setText} maxLength={100} returnKeyType="search" onSubmitEditing={() => setSearch(text.trim())} />
      <Button quiet label="Search" onPress={() => setSearch(text.trim())} />
      <Show from={pupils}>{(list) => {
        const free = list.filter((p) => p.status === 'Active' && p.classId !== classId)
        const without = free.filter((p) => !p.classId && !chosen.includes(p.id))
        return (
          <>
            {free.length === 0 ? <P>No other pupils found. New pupils are added by the class teacher.</P> : null}
            {list.length === 50 ? <Soft>Only the first 50 are shown. Search to find others.</Soft> : null}
            {without.length > 1 ? <Button quiet label={`Choose all ${without.length} without a class`} onPress={() => setChosen([...chosen, ...without.map((p) => p.id)])} /> : null}
            {free.map((p) => (
              <Check key={p.id} label={`${fullName(p)} (${p.admissionNo}), ${p.className ?? 'no class this term'}`} value={chosen.includes(p.id)}
                onChange={(on) => setChosen(on ? [...chosen, p.id] : chosen.filter((id) => id !== p.id))} />
            ))}
          </>
        )
      }}</Show>
      <Note of={act} />
      {chosen.length > 200 ? <Soft>Choose up to 200 at a time.</Soft> : null}
      <Button label={act.busy ? 'Saving…' : `Put ${chosen.length} in ${name}`} disabled={act.busy || !chosen.length || chosen.length > 200} onPress={() => void save()} />
    </Page>
  )
}
