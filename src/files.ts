import { getDocumentAsync } from 'expo-document-picker'
import { File, Paths } from 'expo-file-system'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { launchCameraAsync, launchImageLibraryAsync, requestCameraPermissionsAsync } from 'expo-image-picker'
import { printToFileAsync } from 'expo-print'
import { shareAsync } from 'expo-sharing'
import { Platform } from 'react-native'
import { fromBase64, toUpload } from './api/httpApi'

const EXCEL = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const HTML = 'text/html'

export const saveExcel = (bytes: Uint8Array<ArrayBuffer>, name: string) => save(bytes, name, EXCEL)
export const saveHtml = (bytes: Uint8Array<ArrayBuffer>, name: string) => save(bytes, name, HTML)

/** A browser downloads the file. A phone opens its share sheet, to save or send it. */
async function save(bytes: Uint8Array<ArrayBuffer>, name: string, type: string) {
  if (Platform.OS === 'web') {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([bytes], { type }))
    link.download = name
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
    return
  }
  const file = new File(Paths.cache, name)
  file.create({ overwrite: true })
  file.write(bytes)
  await shareAsync(file.uri, { mimeType: type, dialogTitle: name })
}

/** A browser opens its print window, where people can save a PDF. A phone makes the PDF and opens its share sheet. */
export async function savePdf(html: string, name: string) {
  if (Platform.OS === 'web') return printPage(html, name)
  // A4, in points. Only iPhone needs the margins here: Android takes them from the page itself.
  const { uri } = await printToFileAsync({ html, width: 595, height: 842, margins: { top: 34, right: 34, bottom: 34, left: 34 } })
  const file = new File(Paths.cache, `${name.replace(/[^\p{L}\p{N} .-]/gu, '-')}.pdf`)
  if (file.exists) file.delete()
  await new File(uri).move(file)
  await shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: name })
}

/** In a frame of its own where scripts cannot run, because schools upload the page. */
function printPage(html: string, name: string) {
  return new Promise<void>((resolve, reject) => {
    const frame = document.createElement('iframe')
    frame.title = name
    frame.setAttribute('sandbox', 'allow-same-origin allow-modals')
    frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0'
    frame.onload = () => {
      const page = frame.contentWindow
      if (!page) return reject(new Error('The browser could not open the report card. Try again.'))
      // The browser suggests the title of the outer page as the name of the PDF.
      const title = document.title
      document.title = name
      page.focus()
      page.print()
      document.title = title
      setTimeout(() => frame.remove(), 60_000)
      resolve()
    }
    frame.srcdoc = html
    document.body.append(frame)
  })
}

export interface Upload { name: string; file: Blob }

export const pickExcel = () => pickFile(EXCEL, 2)
export const pickHtml = () => pickFile(HTML, 1)

async function pickFile(type: string, megabytes: number): Promise<Upload | null> {
  const picked = await getDocumentAsync({ type, copyToCacheDirectory: true })
  const chosen = picked.canceled ? null : picked.assets[0]
  if (!chosen) return null
  if ((chosen.size ?? 0) > megabytes * 1024 * 1024) throw new Error(`This file is over ${megabytes} MB.`)
  return { name: chosen.name, file: chosen.file ?? toUpload(chosen.name, type, () => new File(chosen.uri).bytes()) }
}

/** A photo made smaller. Saving it again also removes where it was taken. */
export async function pickPhoto(from: 'camera' | 'library'): Promise<Upload | null> {
  if (from === 'camera' && !(await requestCameraPermissionsAsync()).granted) throw new Error('The camera is not allowed. Turn it on in the settings.')
  const picked = await (from === 'camera' ? launchCameraAsync({ quality: 1 }) : launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 }))
  const picture = picked.canceled ? null : picked.assets[0]
  if (!picture) return null
  try {
    const side = Math.min(1600, Math.max(picture.width, picture.height))
    const drawn = await ImageManipulator.manipulate(picture.uri).resize(picture.width >= picture.height ? { width: side } : { height: side }).renderAsync()
    const saved = await drawn.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true })
    return { name: 'photo.jpg', file: fromBase64((saved.base64 ?? '').replace(/^data:[^,]*,/, ''), 'photo.jpg', 'image/jpeg') }
  } catch {
    throw new Error('This file could not be opened as a picture. Try another one.')
  }
}
