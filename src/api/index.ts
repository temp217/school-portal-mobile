import { createDemoApi } from './demoApi'
import { createHttpApi } from './httpApi'
import type { Server } from './types'

const url = process.env.EXPO_PUBLIC_API_URL
const http = url ? createHttpApi(url.replace(/\/$/, '')) : null

export const isDemo = !http
export const api = http ?? createDemoApi()
/** Only there with a backend. Page and useLoad never use it in the demo. */
export const server = http as Server
