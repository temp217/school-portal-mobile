import { useRouter } from 'expo-router'

/** Goes back, or to the given page when there is nothing to go back to, such as after a reload. */
export function useBack(otherwise: '/school' | '/notices' | '/owner' | `/classes/${string}`) {
  const router = useRouter()
  return () => (router.canGoBack() ? router.back() : router.replace(otherwise))
}
