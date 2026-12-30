import type { Membership, Role } from './models'

export interface SchoolTheme {
  /** Main school colour, as #rrggbb. */
  primary: string
  /** Second colour, for highlights. */
  accent: string
}

export interface School {
  id: string
  name: string
  address: string
  /** Short code that people type to find the school. The backend makes it. */
  joinCode: string
  logoUrl: string | null
  theme: SchoolTheme
}

/** What anyone may see before signing in. Nothing private belongs here. */
export type SchoolBranding = Pick<School, 'id' | 'name' | 'joinCode' | 'logoUrl' | 'theme'>

/** A school in the owner's list. The backend gives the rest only after entering the school. */
export interface MySchool {
  id: string
  name: string
  joinCode: string | null
  logoUrl: string | null
  theme: SchoolTheme | null
}

export interface NewSchool {
  name: string
  address: string
  theme: SchoolTheme
}

/** The backend decides which school this is, from the token. */
export interface SchoolSession {
  school: School
  userId: string
  fullName: string
  /** These only decide what the pages show. The backend checks every request itself. */
  roles: Role[]
}

/** Somebody signed in with a password the school gave them, and must choose their own before going on. */
export interface NewPasswordRequest {
  save(password: string): Promise<void>
  cancel(): void
}

/** The rest of the backend, for people who are signed in. */
export interface Server {
  get<T>(path: string): Promise<T>
  post<T = null>(path: string, body?: unknown): Promise<T>
  put<T = null>(path: string, body?: unknown): Promise<T>
  del(path: string): Promise<null>
  download(path: string): Promise<Uint8Array<ArrayBuffer>>
  /** The full address of a link the backend sent, such as a photo. */
  link(path: string): string
  /** Continues the login saved on this phone, or null when there is none. Throws when the server cannot be reached. */
  restore(): Promise<SchoolSession | null>
  /** Signs in and says which schools this person belongs to. Then enter one of them. */
  signInAnywhere(phone: string, password: string): Promise<Membership[]>
  acceptInvite(code: string, phone: string, password: string): Promise<SchoolSession>
  changePassword(currentPassword: string, newPassword: string): Promise<void>
  signOut(): Promise<void>
  /** Shows the page that asks for a new password. Null takes it away. Signing in waits for it. */
  onNewPassword(show: (request: NewPasswordRequest | null) => void): () => void
  /** Calls back when the login has ended and cannot be renewed. Returns a function that stops it. */
  onSignedOut(listener: () => void): () => void
}

/** A picture ready to upload, already shrunk to a small PNG. */
export interface LogoFile {
  uri: string
  base64: string
}

export interface Api {
  listMySchools(): Promise<MySchool[]>
  /** Demo only. With the backend, a school is made by a command on the server. */
  createSchool(school: NewSchool): Promise<School>
  updateTheme(schoolId: string, theme: SchoolTheme): Promise<School>
  uploadLogo(schoolId: string, logo: LogoFile): Promise<School>
  getBranding(joinCode: string): Promise<SchoolBranding>
  /** Swaps the owner's token for one tied to this school. */
  enterSchool(schoolId: string): Promise<SchoolSession>
  signIn(school: SchoolBranding, phone: string, password: string): Promise<SchoolSession>
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}
