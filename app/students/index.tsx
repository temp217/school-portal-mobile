import { useRouter } from 'expo-router'
import { useState } from 'react'
import type { Student } from '../../src/api/models'
import { useLoad } from '../../src/data'
import { Line, Page, Show } from '../../src/kit'
import { fullName } from '../../src/scores'
import { Button, Field, P, Soft } from '../../src/ui'

export default function Pupils() {
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const pupils = useLoad<Student[]>(`/students?search=${encodeURIComponent(search)}`)
  const router = useRouter()
  return (
    <Page title="Pupils" roles={['Proprietor', 'Head', 'Office']}>
      <Field label="Name or admission number" value={text} onChangeText={setText} maxLength={100} returnKeyType="search" onSubmitEditing={() => setSearch(text.trim())} />
      <Button label="Search" onPress={() => setSearch(text.trim())} />
      <Show from={pupils}>{(list) => (
        <>
          {list.length === 0 ? <P>{search ? 'No pupil found.' : 'No pupils yet. Class teachers add them to their own class.'}</P> : null}
          {list.length === 50 ? <Soft>Only the first 50 are shown. Search to find others.</Soft> : null}
          {list.map((p) => <Line key={p.id} title={fullName(p)} detail={`${p.admissionNo} · ${p.status === 'Left' ? 'Left the school' : p.className ?? 'No class this term'}`} onPress={() => router.push(`/students/${p.id}`)} />)}
        </>
      )}</Show>
    </Page>
  )
}
