import { useRouter } from 'expo-router'
import { server } from '../src/api'
import type { StaffMember } from '../src/api/models'
import { useAction, useLoad } from '../src/data'
import { Card, Confirm, Line, Note, Page, Show } from '../src/kit'
import { useWho } from '../src/session'
import { Button, P, Soft } from '../src/ui'

export default function Staff() {
  const staff = useLoad<StaffMember[]>('/staff')
  const who = useWho()
  const act = useAction()
  const router = useRouter()
  const remove = (person: StaffMember) => act.run(async () => {
    await server.del(`/staff/${person.memberId}`)
    await staff.reload()
  }, `${person.fullName} was removed.`)
  return (
    <Page title="Staff" roles={['Proprietor', 'Head']}>
      {who.proprietor ? <Button label="Invite staff" onPress={() => router.push('/invites')} /> : null}
      <Note of={act} />
      <Show from={staff}>{(list) => (
        <>
          {list.map((person) => who.proprietor && person.role !== 'Proprietor' ? (
            <Card key={person.memberId}>
              <P style={{ fontWeight: '700' }}>{person.fullName}</P>
              <Soft>{person.role} · {person.phone}</Soft>
              <Confirm label={`Remove ${person.fullName}`} yes="Yes, remove" disabled={act.busy} onYes={() => void remove(person)}
                question={`${person.fullName} will lose access at once${person.role === 'Teacher' ? ', and will be taken off every class' : ''}.`} />
            </Card>
          ) : <Line key={person.memberId} title={person.fullName} detail={`${person.role} · ${person.phone}`} />)}
        </>
      )}</Show>
    </Page>
  )
}
