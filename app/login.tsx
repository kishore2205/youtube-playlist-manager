import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Text, TextInput, View } from "react-native";
import { FocusRing } from "../components";
import { Colors } from "../constants/theme";
import { API_URL } from "../services/api";
import { useAuthStore } from "../store/authStore";

export default function Login() {
  const login = useAuthStore((s) => s.login);
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Email and password required");
      return;
    }

    try {
      setLoading(true);
      await login(email.trim().toLowerCase(), password);
      router.replace("/(tabs)");
    } catch (err: any) {
      console.error("login action error", err);
      const msg = err?.response?.data?.message ?? err?.message ?? "Login failed";

      if (!err?.response) {
        // network error
        Alert.alert(
          "Network error",
          `Could not reach server at ${API_URL}. Please ensure the backend is running and reachable from your device (set EXPO_PUBLIC_API_URL if needed).\n\n${msg}`
        );
      } else {
        Alert.alert("Login Error", msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: "center", padding: 20, backgroundColor: "#0f0f0f" }}>
      <Text style={{ color: "#fff", fontSize: 24 }}>Login</Text>

      <TextInput
        placeholder="Email"
        placeholderTextColor="#888"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        style={{ backgroundColor: "#1c1c1c", color: "#fff", padding: 12, marginTop: 10 }}
      />

      <TextInput
        placeholder="Password"
        placeholderTextColor="#888"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        style={{ backgroundColor: "#1c1c1c", color: "#fff", padding: 12, marginTop: 10 }}
      />

      <FocusRing
        onPress={handleLogin}
        disabled={loading}
        style={{ backgroundColor: Colors.light.tint, padding: 14, marginTop: 20 }}
      >
        <Text style={{ color: Colors.light.background, textAlign: "center" }}>
          {loading ? "Signing in..." : "Login"}
        </Text>
      </FocusRing>
    </View>
  );
}
