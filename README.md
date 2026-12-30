# School Portal mobile app

React Native with Expo and TypeScript, for Android and iPhone.

## Run it on your phone

```bash
npm install
npx expo start
```

Install **Expo Go** on the phone, join the same Wi-Fi as the computer, and scan the QR code. If Expo Go
says the project needs another version, update Expo Go or run `npx expo start --android` with an emulator.

It starts on demo data saved on the phone. To use the .NET API, copy `.env.example` to `.env.local`, put in
your computer's Wi-Fi address, and restart. The API must also listen on that address, not only on localhost:
`dotnet run --project src/SchoolPortal.Api --urls http://0.0.0.0:5080` (development only).

With the API, schools are not added in the app. Make one with the backend's `create-school` command and
accept the invite in Swagger. Then sign in here with the school code, the phone number and the password.

`npm run check` checks the types.

## How it fits with the web app

- Same backend. See the routes at http://localhost:5080/swagger while the API runs.
- In a browser, the API must allow the page's address. In development it allows http://localhost:8081.
- `src/theme/colour.ts` is a copy of the web app's file. Change both together.
- `<Branded school={...}>` gives everything inside it the school's colours and faint logo. Read the
  colours with `useColours()`, and never write a school colour into a page.
- The phone remembers the last school, so people type the code once.

## Not built yet

- Accepting an invite in the app, and staying signed in after the app closes.
- The parent, teacher and gate pages, push alerts, and card scanning.
- The app icon and store builds.
