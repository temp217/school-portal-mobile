import { useState } from 'react'
import type { AuditLog } from '../src/api/models'
import { useLoad } from '../src/data'
import { momentText } from '../src/dates'
import { Line, Page, Pages, Show } from '../src/kit'
import { P } from '../src/ui'

/** ExamScoreChanged becomes "Exam score changed". */
const words = (action: string) => action.replace(/(?!^)[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`)

export default function History() {
  const [page, setPage] = useState(1)
  const logs = useLoad<AuditLog[]>(`/audit-logs?page=${page}`)
  return (
    <Page title="History" roles={['Proprietor', 'Head']}>
      <Show from={logs}>{(list) => (
        <>
          {list.length === 0 ? <P>Nothing here yet.</P> : null}
          {list.map((log) => {
            // Some details name rows by their long id, which tells people nothing.
            const details = log.details && !/[0-9a-f]{8}-[0-9a-f]{4}-/.test(log.details) ? ` · ${log.details}` : ''
            return <Line key={log.id} title={`${words(log.action)}${details}`} detail={`${log.userName ?? 'The system'} · ${momentText(log.at)}`} />
          })}
          <Pages page={page} full={list.length === 50} onChange={setPage} />
        </>
      )}</Show>
    </Page>
  )
}
