import { deleteItemAsync, getItemAsync, setItemAsync } from 'expo-secure-store'
import { Platform } from 'react-native'

const KEY = 'login'
export interface SavedLogin { accessToken: string; refreshToken: string; currentSchoolId: string | null }

/**
 * On a phone this is the encrypted store, so people stay signed in for 30 days after they last used it.
 * In a browser it is only for this tab: a reload keeps the login, and closing the tab ends it, which is
 * safer on a shared computer. It also stops two tabs from using the same refresh token, which ends the login.
 */
const web = Platform.OS === 'web'

export async function readLogin(): Promise<SavedLogin | null> {
  try {
    const text = web ? sessionStorage.getItem(KEY) : await getItemAsync(KEY)
    return text ? (JSON.parse(text) as SavedLogin) : null
  } catch {
    // Unreadable, such as after moving to a new phone. The person signs in again.
    return null
  }
}

// One at a time, so an older login can never be written over a newer one.
let writing: Promise<void> = Promise.resolve()

export function saveLogin(login: SavedLogin | null) {
  const text = login && JSON.stringify({ accessToken: login.accessToken, refreshToken: login.refreshToken, currentSchoolId: login.currentSchoolId })
  writing = writing.then(async () => {
    if (web) return text ? sessionStorage.setItem(KEY, text) : sessionStorage.removeItem(KEY)
    await (text ? setItemAsync(KEY, text) : deleteItemAsync(KEY))
  }).catch(() => {}) // It still works until the app closes.
  return writing
}
