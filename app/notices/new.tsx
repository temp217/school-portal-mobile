import { useState } from 'react'
import { server } from '../../src/api'
import { classLabel, type SchoolClass } from '../../src/api/models'
import { useBack } from '../../src/back'
import { useAction, useLoad } from '../../src/data'
import { Check, Choice, Confirm, Note, Page, Show, type Option } from '../../src/kit'
import { useWho } from '../../src/session'
import { Field, P } from '../../src/ui'

const ALL = 'all'

export default function NewNotice() {
  const who = useWho()
  const classes = useLoad<SchoolClass[]>('/classes')
  const [picked, setTo] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [needsReply, setNeedsReply] = useState(false)
  const act = useAction()
  const back = useBack('/notices')

  const isReady = (to?: string) => {
    const missing = [!to && 'choose who it is for', !title.trim() && 'write a title', !body.trim() && 'write a message'].filter(Boolean)
    act.fail(missing.length ? `Before sending, ${missing.join(' and ')}.` : '')
    return !missing.length
  }
  const send = async (to: string) => {
    const sent = await act.run(() => server.post('/notices', { title: title.trim(), body: body.trim(), needsReply, classId: to === ALL ? null : to }))
    if (sent) back()
  }

  return (
    <Page title="Write a notice" roles={['Head', 'Office', 'Teacher']}>
      <Show from={classes}>{(list) => {
        // Teachers can write only to a class they are the class teacher of.
        const mine = list.filter((c) => who.desk || c.teachers.some((t) => t.teacherId === who.userId && !t.subjectId))
        const targets: Option<string>[] = [...(who.desk ? [{ value: ALL, label: 'Whole school' }] : []), ...mine.map((c) => ({ value: c.id, label: classLabel(c) }))]
        if (!targets.length) return <P>Only the class teacher can write to a class.</P>
        // With only one class there is nothing to choose.
        const target = targets.length === 1 ? targets[0] : targets.find((t) => t.value === picked)
        return (
          <>
            <Choice label="Who is it for?" value={target?.value} from={targets} onChange={setTo} />
            <Field label="Title" value={title} onChangeText={setTitle} maxLength={200} />
            <Field label="Message" value={body} onChangeText={setBody} maxLength={4000} multiline numberOfLines={6} style={{ minHeight: 140, paddingTop: 12, textAlignVertical: 'top' }} />
            <Check label="Ask parents to answer yes or no" value={needsReply} onChange={setNeedsReply} />
            <Note of={act} />
            <Confirm label={act.busy ? 'Sending…' : 'Send notice'} yes="Yes, send it" disabled={act.busy} ready={() => isReady(target?.value)} onYes={() => void send(target!.value)}
              question={`This goes to the parents${!target ? '' : target.value === ALL ? ' of the whole school' : ` of ${target.label}`}. It cannot be taken back.`} />
          </>
        )
      }}</Show>
    </Page>
  )
}
