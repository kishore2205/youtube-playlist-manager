# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

---

## Local development notes 🔧

- API host: You can override the API endpoint used by the app by setting the environment variable `EXPO_PUBLIC_API_URL`. This is useful for CI, staging, or running the app against a deployed backend.

  Example (macOS/Linux):

  ```bash
  EXPO_PUBLIC_API_URL=http://api.example.com npm start
  ```

  For Android emulators, `localhost` points to the emulator itself — to reach your machine's host, use `http://10.0.2.2:8000` (this is the default fallback used by the app).

- Web builds: Some native modules do not exist on web. The project includes a small webpack alias (`webpack.config.js`) that maps `react-native-web-webview` imports to `react-native-webview` on web builds. If you see a missing module on web, run `npm install react-native-webview` and restart the dev server.

---

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
