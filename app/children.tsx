import { useRouter } from 'expo-router'
import type { Student } from '../src/api/models'
import { useLoad } from '../src/data'
import { Line, Page, Show } from '../src/kit'
import { fullName } from '../src/scores'
import { P } from '../src/ui'

export default function MyChildren() {
  const children = useLoad<Student[]>('/my-children')
  const router = useRouter()
  return (
    <Page title="My children" roles={['Parent']}>
      <Show from={children}>{(list) => (
        <>
          {list.length === 0 ? <P>No child is linked to you. Ask the class teacher.</P> : null}
          {list.map((child) => <Line key={child.id} title={fullName(child)} detail={child.status === 'Left' ? 'Left the school' : child.className ?? 'No class this term'} onPress={() => router.push(`/students/${child.id}`)} />)}
        </>
      )}</Show>
    </Page>
  )
}
