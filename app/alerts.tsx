import { useEffect, useState } from 'react'
import type { Alert } from '../src/api/models'
import { useAction, useLoad } from '../src/data'
import { momentText } from '../src/dates'
import { Card, Note, Page, Pages, Show } from '../src/kit'
import { canPush, isPushOn, turnOnPush } from '../src/push'
import { Button, P, Soft } from '../src/ui'

export default function Alerts() {
  const [page, setPage] = useState(1)
  const alerts = useLoad<Alert[]>(`/alerts?page=${page}`)
  return (
    <Page title="Alerts" roles={['Parent']}>
      {canPush ? <PhoneAlerts /> : null}
      <Show from={alerts}>{(list) => (
        <>
          {list.length === 0 ? <P>No alerts yet. You will see here when your child arrives, leaves or is absent.</P> : null}
          {list.map((alert) => (
            <Card key={alert.id}>
              <P style={{ fontWeight: '700' }}>{alert.title}</P><P>{alert.body}</P><Soft>{momentText(alert.at)}</Soft>
            </Card>
          ))}
          <Pages page={page} full={list.length === 50} onChange={setPage} />
        </>
      )}</Show>
    </Page>
  )
}

/** Asks only when the parent presses the button, because a phone lets an app ask just once. */
function PhoneAlerts() {
  const [on, setOn] = useState<boolean | null>(null)
  const act = useAction()
  useEffect(() => { isPushOn().then(setOn, () => setOn(false)) }, [])
  const turnOn = async () => {
    if (await act.run(turnOnPush, 'This phone will now get alerts.')) setOn(true)
  }
  return (
    <>
      {on === false ? <Button label={act.busy ? 'Turning on…' : 'Get alerts on this phone'} disabled={act.busy} onPress={() => void turnOn()} /> : null}
      <Note of={act} />
    </>
  )
}
