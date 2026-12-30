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

`npm run check` checks the types.

## How it fits with the web app

- Same backend routes. They are listed in the web app's README.md.
- `src/theme/colour.ts` is a copy of the web app's file. Change both together.
- `<Branded school={...}>` gives everything inside it the school's colours and faint logo. Read the
  colours with `useColours()`, and never write a school colour into a page.
- The phone remembers the last school, so people type the code once.

## Not built yet

- Owner sign-up and sign-in, and staying signed in after the app closes.
- The parent, teacher and gate pages, push alerts, and card scanning.
- The app icon and store builds.
