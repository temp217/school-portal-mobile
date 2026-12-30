import { useState } from 'react'
import { server } from '../src/api'
import { cleanPhone } from '../src/api/httpApi'
import type { Invite, InviteCode, Relationship, Role } from '../src/api/models'
import { useAction, useLoad } from '../src/data'
import { momentText } from '../src/dates'
import { Card, Choice, CodeToGive, Confirm, Line, Note, options, Page, PhoneField, Show } from '../src/kit'
import { useWho } from '../src/session'
import { Button, Field, H2, P, Soft } from '../src/ui'

type Given = { name: string; phone: string; code: InviteCode }

export default function Invites() {
  const invites = useLoad<Invite[]>('/invites')
  const who = useWho()
  const [given, setGiven] = useState<Given | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const act = useAction()
  const give = (next: Given) => { setGiven(next); setEditing(null); void invites.reload() }
  const cancel = (invite: Invite) => act.run(async () => {
    await server.del(`/invites/${invite.id}`)
    await invites.reload()
  }, `The invite for ${invite.fullName} was cancelled.`)

  return (
    <Page title="Invites" roles={['Proprietor', 'Head', 'Teacher']}>
      {given ? <CodeToGive {...given} /> : null}
      {who.proprietor ? <InviteStaff onDone={give} /> : <Soft>To invite a parent, open the pupil and choose Parents.</Soft>}
      <Note of={act} />
      <H2>Sent</H2>
      <Show from={invites}>{(list) => (
        <>
          {list.length === 0 ? <P>No invites yet.</P> : null}
          {list.map((invite) => {
            const about = `${invite.role}${invite.studentName ? ` of ${invite.studentName}` : ''} · ${invite.phone}`
            if (invite.state !== 'Waiting') return <Line key={invite.id} title={invite.fullName} detail={about} side={invite.state} />
            if (editing === invite.id) return <EditInvite key={invite.id} invite={invite} onClose={() => setEditing(null)} onDone={give} />
            return (
              <Card key={invite.id}>
                <P style={{ fontWeight: '700' }}>{invite.fullName}</P>
                <Soft>{about}</Soft>
                <Soft>Waiting until {momentText(invite.expiresAt)}</Soft>
                {invite.canEdit ? <Button quiet label="Correct it or get a new code" onPress={() => setEditing(invite.id)} /> : null}
                <Confirm label="Cancel invite" yes="Yes, cancel it" question={`The code for ${invite.fullName} will stop working.`} disabled={act.busy} onYes={() => void cancel(invite)} />
              </Card>
            )
          })}
        </>
      )}</Show>
    </Page>
  )
}

function InviteStaff({ onDone }: { onDone: (given: Given) => void }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState<Role | null>(null)
  const act = useAction()
  const send = async () => {
    if (!name.trim() || !phone.trim() || !role) return act.fail('Enter the name and phone number, and choose the job.')
    const person = { fullName: name.trim(), phone: cleanPhone(phone), role }
    await act.run(async () => {
      const code = await server.post<InviteCode>('/invites/staff', person)
      setName(''); setPhone(''); setRole(null)
      onDone({ name: person.fullName, phone: person.phone, code })
    })
  }
  return (
    <Card>
      <H2>Invite staff</H2>
      <Field label="Full name" value={name} onChangeText={setName} maxLength={200} autoCapitalize="words" autoComplete="off" />
      <PhoneField value={phone} onChangeText={setPhone} />
      <Choice<Role> label="Job" value={role} from={options<Role>('Head', 'Teacher', 'Office', 'Gate')} onChange={setRole} />
      <Note of={act} />
      <Button label={act.busy ? 'Making the code…' : 'Make invite code'} disabled={act.busy} onPress={() => void send()} />
    </Card>
  )
}

function EditInvite({ invite, onDone, onClose }: { invite: Invite; onDone: (given: Given) => void; onClose: () => void }) {
  const [name, setName] = useState(invite.fullName)
  const [phone, setPhone] = useState(invite.phone)
  // The list does not say what was chosen before. Left alone, these stay as they were.
  const [relationship, setRelationship] = useState<Relationship>()
  const [pickUp, setPickUp] = useState<boolean>()
  const act = useAction()
  const save = async () => {
    const person = { fullName: name.trim(), phone: cleanPhone(phone) }
    if (!person.fullName || !person.phone) return act.fail('Enter the name and phone number.')
    await act.run(async () => {
      const code = await server.put<InviteCode>(`/invites/${invite.id}`, { ...person, relationship, canPickUp: pickUp })
      onDone({ name: person.fullName, phone: person.phone, code })
    })
  }
  return (
    <Card>
      <Soft>You can do this one time. The old code stops working and you get a new one.</Soft>
      <Field label="Full name" value={name} onChangeText={setName} maxLength={200} />
      <PhoneField value={phone} onChangeText={setPhone} />
      {invite.role === 'Parent' ? (
        <>
          <Choice label="Relationship (only to change it)" value={relationship} from={options<Relationship>('Mother', 'Father', 'Guardian')} onChange={setRelationship} />
          <Choice label="May pick up the child (only to change it)" value={pickUp} from={[{ value: true, label: 'Yes' }, { value: false, label: 'No' }]} onChange={setPickUp} />
        </>
      ) : null}
      <Note of={act} />
      <Button label={act.busy ? 'Saving…' : 'Save and get a new code'} disabled={act.busy} onPress={() => void save()} />
      <Button quiet label="Back" onPress={onClose} />
    </Card>
  )
}
