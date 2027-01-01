# School Portal mobile app

React Native with Expo and TypeScript, for Android and iPhone.

## Run it on your phone

```bash
npm install
npx expo start
```

Install **Expo Go** on the phone, join the same Wi-Fi as the computer, and scan the QR code. If Expo Go
says the project needs another version, update Expo Go or run `npx expo start --android` with an emulator.

With no backend address it runs a small demo, for the logo and colours only. To use the .NET API, copy `.env.example` to `.env.local`, put in
your computer's Wi-Fi address, and restart. The API must also listen on that address, not only on localhost:
`dotnet run --project src/SchoolPortal.Api --urls http://0.0.0.0:5080` (development only).

With the API, schools are not added in the app. Make one with the backend's `create-school` command and
accept the invite in Swagger. Then sign in here with the phone number and the password.

`npm run check` checks the types, and `npm test` runs the tests. They need no backend: each test gives the answers itself.

## How it fits with the web app

- Same backend. See the routes at http://localhost:5080/swagger while the API runs.
- In a browser, the API must allow the page's address. In development it allows http://localhost:8081.
- `src/theme/colour.ts` is a copy of the web app's file. Change both together.
- `<Branded school={...}>` gives everything inside it the school's colours and faint logo. Read the
  colours with `useColours()`, and never write a school colour into a page.
- The first page is the sign-in page. The phone remembers the last school, for its logo and colours only.
- `/s/<school code>` is a school's own sign-in page, for a link that the school shares.

## Pages

`app/` has one file for each page. The menu in `app/school.tsx` shows only what a person's role can use.

| Who | Pages |
|---|---|
| Everybody | Accept an invite, notices, my account |
| Proprietor and head | Terms, classes and their teachers, staff, grades (the head changes them), history, gate record. Look at pupils, scores and results |
| Proprietor only | School details, logo and colours, the report card template, inviting staff and resetting their passwords |
| Head only | Subjects, the subjects of each class, moving pupils, marking them as left. Approve and reopen results, and show them to parents, moving classes up in a new school year |
| Head and office | Notices to the whole school |
| Office and gate | Scan ID cards in and out |
| Class teacher | Picking pupils for the term, adding new ones (one at a time or from Excel), parents and their passwords, photos, ID cards, register, scores, results, Excel templates. Showing each test, and the approved results, to parents |
| Subject teacher | Scores for their own subject |
| Parent | Agreeing to the use of their child's data, their children, with the main photo as the background, the test scores and results that were shown to them, alerts, answers to notices |

- Start a page with `<Page>`, load with `useLoad`, and save with `useAction`. They handle the login, the
  school's colours, errors and double presses. They are in `src/kit.tsx` and `src/data.ts`.
- Hiding a page or a button is only to keep things tidy. The backend decides who may do what.
- In browsers with no QR scanner of their own, Expo downloads one from jsdelivr.net when the camera opens.

## Staying signed in

A phone keeps the login in its encrypted storage, for 30 days after it was last used. A browser keeps it only
for the open tab: a reload is fine, and closing the tab signs out. See `src/api/saved-login.ts`.

## Turning on push alerts

The code is ready, but it needs accounts that only the owner can make. Until then the button for it is hidden.

1. Make a free account at expo.dev. Then run `npx eas-cli init`, which writes the project id in `app.json`.
2. Choose the app's id for the stores, such as `com.yourcompany.schoolportal`, and put it in `app.json` as
   `ios.bundleIdentifier` and `android.package`. It cannot change after the app is in a store.
3. Android: make a Firebase project with that id. Put its `google-services.json` here, and name it in
   `app.json` as `android.googleServicesFile`. Upload the service account key with `npx eas-cli credentials`.
   Never put that key in git.
4. iPhone: join the Apple Developer Program, which costs money each year. EAS makes the push key when it builds.
5. Build and install the app with `npx eas-cli build`. Expo Go on Android cannot get these alerts. On an iPhone
   it may, for a test, after step 1 and step 6.
6. On the backend, set `Push__Sender=Expo`.
7. Sign in as a parent, open Alerts, and press "Get alerts on this phone".

## Not built yet

- Push alerts in browsers. Parents read them on the Alerts page there.
- Taking consent back in the app. Parents ask the school.
- Resetting a forgotten password alone, by SMS or email. Now the class teacher does it for parents, the proprietor
  for staff, and the platform owner for proprietors, with a command on the backend.
- Store builds.
