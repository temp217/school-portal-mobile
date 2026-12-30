import { Stack } from 'expo-router'
import { ChooseOwnPassword } from '../src/ChooseOwnPassword'
import { PushWatcher } from '../src/push'
import { SessionProvider } from '../src/session'

export default function Layout() {
  return (
    <SessionProvider>
      <PushWatcher />
      <ChooseOwnPassword />
      <Stack screenOptions={{ headerShown: false }} />
    </SessionProvider>
  )
}
