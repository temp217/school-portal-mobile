import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants, { ExecutionEnvironment } from 'expo-constants'
import { useRouter } from 'expo-router'
import { useEffect } from 'react'
import { Platform } from 'react-native'
import { isDemo, server } from './api'
import { useSession, useWho } from './session'

const DEVICE = 'push-device'
// "eas init" writes this in app.json. Without it, Expo cannot send to the app.
const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId

const inExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient
/** Alerts do not reach browsers, or Expo Go on Android. Expo Go on an iPhone is good enough for a test. */
export const canPush = !isDemo && Platform.OS !== 'web' && !!projectId && !(inExpoGo && Platform.OS === 'android')

// Loaded only when it can work, because Expo Go on Android stops with an error.
const load = () => import('expo-notifications')

async function register() {
  const notifications = await load()
  const { data: pushToken } = await notifications.getExpoPushTokenAsync({ projectId })
  const { id } = await server.post<{ id: string }>('/devices', { pushToken, platform: Platform.OS === 'ios' ? 'Iphone' : 'Android' })
  await AsyncStorage.setItem(DEVICE, id)
}

/** Android shows its question only when a channel exists, so that comes first. */
async function prepare() {
  const notifications = await load()
  notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  })
  if (Platform.OS === 'android')
    await notifications.setNotificationChannelAsync('default', { name: 'School alerts', importance: notifications.AndroidImportance.HIGH })
  return notifications
}

export async function isPushOn() {
  return canPush && (await (await load()).getPermissionsAsync()).granted && (await AsyncStorage.getItem(DEVICE)) !== null
}

export async function turnOnPush() {
  const notifications = await prepare()
  if (!(await notifications.requestPermissionsAsync()).granted) throw new Error('Alerts are not allowed. Turn them on for this app in the phone settings.')
  await register()
}

/** Before signing out, so this phone stops getting that person's alerts. */
export async function turnOffPush() {
  if (!canPush) return
  const id = await AsyncStorage.getItem(DEVICE)
  if (id) await server.del(`/devices/${id}`).catch(() => {})
  await AsyncStorage.removeItem(DEVICE)
  // Also stops them when the server could not be reached.
  await (await load()).unregisterForNotificationsAsync().catch(() => {})
}

/** Keeps the phone's address up to date, and opens the Alerts page when somebody presses an alert. */
export function PushWatcher() {
  const { session } = useSession()
  const { parent } = useWho()
  const router = useRouter()
  const listens = canPush && !!session && parent
  const userId = session?.userId

  useEffect(() => {
    if (!listens) return
    let stopped = false
    let stop = () => {}
    const start = async () => {
      const notifications = await prepare()
      if (stopped) return
      const open = () => { notifications.clearLastNotificationResponse(); router.push('/alerts') }
      const pressed = notifications.addNotificationResponseReceivedListener(open)
      stop = () => pressed.remove()
      // The press that opened the app came before anybody was listening.
      if (notifications.getLastNotificationResponse()) open()
      if ((await notifications.getPermissionsAsync()).granted) await register()
    }
    // No network now. It is tried again the next time the app opens.
    start().catch(() => {})
    return () => { stopped = true; stop() }
  }, [listens, userId, router])
  return null
}
