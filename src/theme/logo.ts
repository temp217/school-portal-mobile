import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { launchImageLibraryAsync } from 'expo-image-picker'
import UPNG from 'upng-js'
import type { LogoFile, SchoolTheme } from '../api/types'
import { coloursFromPixels } from './colour'

export interface ReadyLogo extends LogoFile {
  colours: SchoolTheme | null
}

/** Opens the photo library. Returns null when the person closes it without choosing. */
export async function pickLogo(): Promise<ReadyLogo | null> {
  const picked = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 })
  const picture = picked.canceled ? null : picked.assets[0]
  if (!picture) return null
  if ((picture.fileSize ?? 0) > 5 * 1024 * 1024) throw new Error('This picture is over 5 MB. Use a smaller one.')

  try {
    const size = Math.max(picture.width, picture.height)
    const logo = await asPng(picture.uri, picture.width >= picture.height, Math.min(512, size))
    const sample = await asPng(logo.uri, true, 64)
    return { ...logo, colours: coloursFromPixels(pixelsOf(sample.base64)) }
  } catch {
    throw new Error('This file could not be opened as a picture. Try another one.')
  }
}

async function asPng(uri: string, isWide: boolean, side: number): Promise<LogoFile> {
  const drawn = await ImageManipulator.manipulate(uri).resize(isWide ? { width: side } : { height: side }).renderAsync()
  const saved = await drawn.saveAsync({ format: SaveFormat.PNG, base64: true })
  return { uri: saved.uri, base64: (saved.base64 ?? '').replace(/^data:[^,]*,/, '') }
}

function pixelsOf(base64: string) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
  return new Uint8Array(UPNG.toRGBA8(UPNG.decode(bytes.buffer))[0]!)
}
