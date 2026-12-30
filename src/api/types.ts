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
export type SchoolBranding = Pick<School, 'name' | 'joinCode' | 'logoUrl' | 'theme'>

export interface NewSchool {
  name: string
  address: string
  theme: SchoolTheme
}

/** The backend decides which school this is, from the token. */
export interface SchoolSession {
  school: School
}

/** A picture ready to upload, already shrunk to a small PNG. */
export interface LogoFile {
  uri: string
  base64: string
}

export interface Api {
  listMySchools(): Promise<School[]>
  createSchool(school: NewSchool): Promise<School>
  updateTheme(schoolId: string, theme: SchoolTheme): Promise<School>
  uploadLogo(schoolId: string, logo: LogoFile): Promise<School>
  getBranding(joinCode: string): Promise<SchoolBranding>
  /** Swaps the owner's token for one tied to this school. */
  enterSchool(schoolId: string): Promise<SchoolSession>
  signIn(joinCode: string, phone: string, password: string): Promise<SchoolSession>
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}
