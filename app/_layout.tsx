import { Stack, useRouter } from "expo-router";
import { useEffect } from "react";
import { setUnauthorizedHandler } from "../services/api";
import { useAuthStore } from "../store/authStore";

export default function RootLayout() {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    // Register global unauthorized handler to centralize 401 handling
    setUnauthorizedHandler(() => {
      try {
        // directly clear store and navigate to login
        logout();
        router.replace("/login");
      } catch (err) {
        console.error('unauthorized handler failed', err);
      }
    });

    return () => setUnauthorizedHandler(() => {});
  }, [logout, router]);

  return (
    // Start the app at the main tabs by default
    <Stack initialRouteName="(tabs)" screenOptions={{ headerShown: false }}>
      {/* Main app */}
      <Stack.Screen name="(tabs)" />

      {/* Auth screens */}
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
    </Stack>
  );
}
