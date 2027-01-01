import { server } from '../src/api'
import type { Consent, Student } from '../src/api/models'
import { useAction, useLoad } from '../src/data'
import { momentText } from '../src/dates'
import { Card, Note, Page, Show } from '../src/kit'
import { fullName } from '../src/scores'
import { useSession } from '../src/session'
import { Button, H2, P, Soft } from '../src/ui'

/** A parent reads what the school keeps, and agrees for each child. */
export default function ConsentPage() {
  const { session } = useSession()
  const children = useLoad<Student[]>('/my-children')
  return (
    <Page title="Your child's data" roles={['Parent']}>
      <Card>
        <H2>What {session?.school.name} keeps</H2>
        <P>Your child's name, admission number, class, gender, date of birth and photos. Also when they come in and go out, their attendance, test scores, results and teachers' comments.</P>
        <H2>Who sees it</H2>
        <P>The staff of the school who need it, and the parents linked to your child.</P>
        <P>Other companies keep or carry some of it for the school. Photos are kept by Cloudinary. Alerts on a phone name your child, and pass through Expo and Google or Apple.</P>
        <Soft>To ask a question, or to change your mind later, speak to the school.</Soft>
      </Card>
      <Show from={children}>{(list) => (
        <>
          {list.length === 0 ? <P>No child is linked to you. Ask the class teacher.</P> : null}
          {list.map((child) => <Child key={child.id} child={child} />)}
        </>
      )}</Show>
    </Page>
  )
}

function Child({ child }: { child: Student }) {
  const path = `/students/${child.id}/consent`
  const consent = useLoad<Consent>(path)
  const act = useAction()
  const agree = () => act.run(async () => {
    await server.post(path)
    await consent.reload()
  })
  return (
    <Card>
      <H2>{fullName(child)}</H2>
      <Show from={consent}>{({ consentAt }) => (consentAt
        ? <P>You agreed: {momentText(consentAt)}.</P>
        : <Button label={act.busy ? 'Saving…' : `I agree, for ${child.firstName}`} disabled={act.busy} onPress={() => void agree()} />)}</Show>
      <Note of={act} />
    </Card>
  )
}
