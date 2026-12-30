import { useState } from 'react'
import { server } from '../src/api'
import type { ReportCard, ReportTemplate } from '../src/api/models'
import { useAction, useLoad } from '../src/data'
import { momentText } from '../src/dates'
import { pickHtml, saveHtml, savePdf } from '../src/files'
import { Card, Confirm, Line, Note, Opener, Page, Show } from '../src/kit'
import { Button, H2, P, Soft } from '../src/ui'

const URL = '/school/report-template'

/** The proprietor sets one report card for the school. The app fills it in for each pupil. */
export default function ReportCardPage() {
  const template = useLoad<ReportTemplate>(URL)
  const [doing, setDoing] = useState('')
  const act = useAction()
  const run = (name: string, work: () => Promise<unknown>, done = '') => {
    setDoing(name)
    void act.run(work, done)
  }
  const label = (name: string) => (act.busy && doing === name ? 'Working…' : name)

  const example = async () => {
    const page = await server.get<ReportCard>(`${URL}/preview`)
    await savePdf(page.html, page.fileName)
  }
  const upload = async () => {
    const chosen = await pickHtml()
    if (!chosen) return
    const form = new FormData()
    form.append('file', chosen.file, chosen.name)
    await server.put(URL, form)
    await template.reload()
  }

  return (
    <Page title="Report card" roles={['Proprietor']}>
      <P>The app fills in this template for each pupil: names, scores, grades, attendance, behaviour and comments. Parents get it as a PDF when the head releases the results.</P>
      <Show from={template}>{(now) => (
        <>
          <Line title={now.fileName ?? 'Our sample'} detail={now.uploadedAt ? `Your own template, uploaded ${momentText(now.uploadedAt)}` : 'You have not uploaded your own yet'} />
          <Button label={label('See an example')} disabled={act.busy} onPress={() => run('See an example', example)} />
          <Card>
            <H2>Make it your own</H2>
            <P>1. Download the template and open it in a text editor on a computer.</P>
            <P>2. Change the words, colours and order. Leave the blanks, such as {'{{StudentName}}'}, as they are, or move them.</P>
            <P>3. Save it, upload it here, and look at the example.</P>
            <Button quiet label={label('Download the template')} disabled={act.busy} onPress={() => run('Download the template', async () => saveHtml(await server.download(`${URL}/file`), 'report-card.html'))} />
            <Button quiet label={label('Upload your template')} disabled={act.busy} onPress={() => run('Upload your template', upload)} />
          </Card>
          <Note of={act} />
          {now.fileName ? (
            <Confirm label="Go back to our sample" yes="Yes, use the sample" disabled={act.busy} question="Your own template will be removed. Download it first if you want to keep it."
              onYes={() => run('', async () => { await server.del(URL); await template.reload() }, 'The school uses our sample now.')} />
          ) : null}
          <Opener label="Every blank you can use">{() => (
            <>
              {now.blanks.map((blank) => <P key={blank.name} selectable>{`{{${blank.name}}}`}: {blank.meaning}{blank.repeatedIn ? `. Only in the part that repeats, from {{#${blank.repeatedIn}}} to {{/${blank.repeatedIn}}}` : ''}</P>)}
              <Soft>A picture must be inside the file. Pictures from the internet do not show.</Soft>
            </>
          )}</Opener>
        </>
      )}</Show>
    </Page>
  )
}
