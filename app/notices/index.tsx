import { useRouter } from 'expo-router'
import { useState } from 'react'
import { server } from '../../src/api'
import { classLabel, type Notice, type NoticeReply, type SchoolClass, type Student } from '../../src/api/models'
import { useAction, useLoad } from '../../src/data'
import { momentText } from '../../src/dates'
import { Card, Choice, Line, Note, Opener, Page, Pages, Show } from '../../src/kit'
import { useWho } from '../../src/session'
import { Button, H2, P, Soft } from '../../src/ui'

export default function Notices() {
  const [page, setPage] = useState(1)
  const who = useWho()
  const router = useRouter()
  const notices = useLoad<Notice[]>(`/notices?page=${page}`)
  const classes = useLoad<SchoolClass[]>(who.office || who.teacher ? '/classes' : null).data ?? []
  const children = useLoad<Student[]>(who.parent ? '/my-children' : null).data ?? []
  const leads = (classId: string | null) => classes.some((c) => c.id === classId && c.teachers.some((t) => t.teacherId === who.userId && !t.subjectId))
  const canSend = who.office || classes.some((c) => leads(c.id))

  return (
    <Page title="Notices">
      {canSend ? <Button label="Write a notice" onPress={() => router.push('/notices/new')} /> : null}
      <Show from={notices}>{(list) => (
        <>
          {list.length === 0 ? <P>No notices yet.</P> : null}
          {list.map((notice) => {
            const target = classes.find((c) => c.id === notice.classId)
            const to = !notice.classId ? 'Whole school' : target ? classLabel(target) : 'One class'
            return (
              <Card key={notice.id}>
                <H2>{notice.title}</H2>
                <P>{notice.body}</P>
                <Soft>{notice.sentBy} · {to} · {momentText(notice.sentAt)}</Soft>
                {notice.needsReply
                  ? children.filter((child) => child.status === 'Active' && (!notice.classId || child.classId === notice.classId))
                    .map((child) => <Reply key={child.id} notice={notice} child={child} onSaved={notices.reload} />)
                  : null}
                {notice.needsReply && (who.office || leads(notice.classId))
                  ? <Opener label="See the answers" title="Answers">{() => <Answers noticeId={notice.id} />}</Opener> : null}
              </Card>
            )
          })}
          <Pages page={page} full={list.length === 50} onChange={setPage} />
        </>
      )}</Show>
    </Page>
  )
}

function Reply({ notice, child, onSaved }: { notice: Notice; child: Student; onSaved: () => Promise<void> }) {
  const act = useAction()
  const mine = notice.myReplies.find((reply) => reply.studentId === child.id)
  const answer = (value: boolean) => act.run(async () => {
    await server.put(`/notices/${notice.id}/reply`, { studentId: child.id, answer: value })
    await onSaved()
  }, 'Your answer was sent.')
  return (
    <>
      <Choice label={`Your answer for ${child.firstName}`} value={mine?.answer} disabled={act.busy}
        from={[{ value: true, label: 'Yes' }, { value: false, label: 'No' }]} onChange={(value) => void answer(value)} />
      <Note of={act} />
    </>
  )
}

function Answers({ noticeId }: { noticeId: string }) {
  const replies = useLoad<NoticeReply[]>(`/notices/${noticeId}/replies`)
  return (
    <Show from={replies}>{(list) => (
      <>
        <P>{list.filter((r) => r.answer).length} yes, {list.filter((r) => !r.answer).length} no</P>
        {list.map((r) => <Line key={r.studentId} title={r.studentName} detail={r.parentName} side={r.answer ? 'Yes' : 'No'} />)}
      </>
    )}</Show>
  )
}
