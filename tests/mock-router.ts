import { useEffect } from 'react'

export const params: Record<string, string> = {}
export const router = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), dismissTo: jest.fn(), canGoBack: () => true }
export const useRouter = () => router
export const useLocalSearchParams = () => params
export const useFocusEffect = (effect: () => void) => useEffect(effect, [effect])
export const Redirect = () => null
