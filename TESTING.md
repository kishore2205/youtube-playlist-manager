# Testing Guide

This document lists manual test steps and a small unit test for tag parsing.

## Manual test steps

1. Auth & Navigation
   - Open the app on simulator/device/web and verify you can register and login.
   - Confirm safe navigation to the (tabs) home after login.

2. Create Playlist
   - Open **Create Playlist** and enter a title (min 3 chars).
   - Add a thumbnail URL (optional), set privacy, add tags like: `cooking, #favorites`.
   - Press **Create** and confirm the playlist appears in the Playlists list and the preview shows thumbnail & tags.

3. Add Video
   - Open a playlist and paste a YouTube link or add from Search.
   - Confirm the video appears in the playlist list with thumbnail (if available).

4. Playback
   - Open a video: on iOS/Android it should use the native player; on Web it embeds in a WebView iframe.
   - If autoplay is blocked by the browser, use the play button.

5. Notes
   - Add a timestamped note (e.g., 02:15) and verify it appears in the notes list.

6. Reminders
   - Use the **In 1 hour** and **Tomorrow 9 AM** quick buttons to schedule reminders.
   - On Web: browser will show immediate notification (scheduling not supported without service workers).
   - On native: ensure `expo-notifications` is installed & configured and verify scheduled notification is delivered (or visible in pending list).
   - Try **Custom** to pick a date/time and verify the reminder appears in the pending list and can be canceled.

   ### Installing & configuring `expo-notifications`

   1. Install the package:

   ```bash
   npm install expo-notifications
   # or: yarn add expo-notifications
   ```

   2. (Optional) If you are using a custom dev client or building a standalone app, run:

   ```bash
   npx expo prebuild
   # then build with `eas build` or `expo run:android` / `expo run:ios`
   ```

   3. Add Android runtime permission for Android 13+ in `app.json` (or `app.config.js`):

   ```json
   {
      "expo": {
         "android": {
            "permissions": ["POST_NOTIFICATIONS"]
         }
      }
   }
   ```

   4. Request permissions at runtime and initialize the notification handler in your app entry (example using the provided service):

   ```ts
   // app/_layout.tsx (or App.tsx)
   import notifications from './services/notifications';

   notifications.initNotifications();
   await notifications.requestPermissionsAsync();
   ```

   Notes:
   - Scheduling local notifications requires `expo-notifications` to be available on the native runtime; if you see “Failed to schedule reminder. Install and configure expo-notifications.” the app could be running in a web environment or in an Expo environment without the native module installed.
   - In Expo Go some notification features differ; if scheduling doesn't work in Expo Go, try a local build or a custom dev client.

## Automated tag parsing test

Run the small unit test for tag parsing:

```bash
npm run test:tags
```

This validates the `tags` parsing logic used in the Create Playlist screen.

---

If you run into any failing tests or runtime errors, paste the Metro/redbox stack trace or browser console errors and I'll help debug them.