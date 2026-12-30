import { createDemoApi } from './demoApi'
import { createHttpApi } from './httpApi'

const url = process.env.EXPO_PUBLIC_API_URL

export const isDemo = !url
export const api = url ? createHttpApi(url.replace(/\/$/, '')) : createDemoApi()
