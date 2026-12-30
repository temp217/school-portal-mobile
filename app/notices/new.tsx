import { useRouter } from 'expo-router'
import { useState } from 'react'
import { server } from '../../src/api'
import { classLabel, type SchoolClass } from '../../src/api/models'
import { useAction, useLoad } from '../../src/data'
import { Check, Choice, Confirm, Note, Page, Show, type Option } from '../../src/kit'
import { useWho } from '../../src/session'
import { Field, P } from '../../src/ui'

const ALL = 'all'

export default function NewNotice() {
  const who = useWho()
  const classes = useLoad<SchoolClass[]>('/classes')
  const [to, setTo] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [needsReply, setNeedsReply] = useState(false)
  const act = useAction()
  const router = useRouter()

  const send = async () => {
    if (!to || !title.trim() || !body.trim()) return act.fail('Choose who it is for, and write a title and a message.')
    const sent = await act.run(() => server.post('/notices', { title: title.trim(), body: body.trim(), needsReply, classId: to === ALL ? null : to }))
    if (sent) router.back()
  }

  return (
    <Page title="Write a notice" roles={['Proprietor', 'Head', 'Office', 'Teacher']}>
      <Show from={classes}>{(list) => {
        // Teachers can write only to a class they are the class teacher of.
        const mine = list.filter((c) => who.office || c.teachers.some((t) => t.teacherId === who.userId && !t.subjectId))
        const targets: Option<string>[] = [...(who.office ? [{ value: ALL, label: 'Whole school' }] : []), ...mine.map((c) => ({ value: c.id, label: classLabel(c) }))]
        if (!targets.length) return <P>Only the class teacher can write to a class.</P>
        const target = targets.find((t) => t.value === to)
        return (
          <>
            <Choice label="Who is it for?" value={to} from={targets} onChange={setTo} />
            <Field label="Title" value={title} onChangeText={setTitle} maxLength={200} />
            <Field label="Message" value={body} onChangeText={setBody} maxLength={4000} multiline numberOfLines={6} style={{ minHeight: 140, paddingTop: 12, textAlignVertical: 'top' }} />
            <Check label="Ask parents to answer yes or no" value={needsReply} onChange={setNeedsReply} />
            <Note of={act} />
            <Confirm label={act.busy ? 'Sending…' : 'Send notice'} yes="Yes, send it" disabled={act.busy} onYes={() => void send()}
              question={`This goes to the parents${!target ? '' : target.value === ALL ? ' of the whole school' : ` of ${target.label}`}. It cannot be taken back.`} />
          </>
        )
      }}</Show>
    </Page>
  )
}
