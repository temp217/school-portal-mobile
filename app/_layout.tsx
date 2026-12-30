import { Stack } from 'expo-router'
import { PushWatcher } from '../src/push'
import { SessionProvider } from '../src/session'

export default function Layout() {
  return (
    <SessionProvider>
      <PushWatcher />
      <Stack screenOptions={{ headerShown: false }} />
    </SessionProvider>
  )
}
