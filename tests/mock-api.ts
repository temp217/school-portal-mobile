/** Stands in for src/api, so that no test can reach a real server. */
export const isDemo = false
export const api = {}
export const server = {
  get: jest.fn(), post: jest.fn(), put: jest.fn(), del: jest.fn(), download: jest.fn(), restore: jest.fn(),
  link: (path: string) => path, onSignedOut: () => () => {}, onNewPassword: () => () => {},
}
