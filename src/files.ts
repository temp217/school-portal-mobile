import { getDocumentAsync } from 'expo-document-picker'
import { File, Paths } from 'expo-file-system'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { launchCameraAsync, launchImageLibraryAsync, requestCameraPermissionsAsync } from 'expo-image-picker'
import { shareAsync } from 'expo-sharing'
import { Platform } from 'react-native'
import { fromBase64, toUpload } from './api/httpApi'

const EXCEL = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

/** A browser downloads the file. A phone opens its share sheet, to save or send it. */
export async function saveExcel(bytes: Uint8Array<ArrayBuffer>, name: string) {
  if (Platform.OS === 'web') {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([bytes], { type: EXCEL }))
    link.download = name
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
    return
  }
  const file = new File(Paths.cache, name)
  file.create({ overwrite: true })
  file.write(bytes)
  await shareAsync(file.uri, { mimeType: EXCEL, dialogTitle: name })
}

export interface Upload { name: string; file: Blob }

export async function pickExcel(): Promise<Upload | null> {
  const picked = await getDocumentAsync({ type: EXCEL, copyToCacheDirectory: true })
  const chosen = picked.canceled ? null : picked.assets[0]
  if (!chosen) return null
  if ((chosen.size ?? 0) > 2 * 1024 * 1024) throw new Error('This file is over 2 MB.')
  return { name: chosen.name, file: chosen.file ?? toUpload(chosen.name, EXCEL, () => new File(chosen.uri).bytes()) }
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
