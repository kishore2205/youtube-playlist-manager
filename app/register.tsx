import { Link, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Text, TextInput, View } from "react-native";
import { FocusRing } from "../components";
import { Colors } from "../constants/theme";
import { API_URL } from "../services/api";
import { useAuthStore } from "../store/authStore";

export default function Register() {
  const register = useAuthStore((s) => s.register);
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    const n = name.trim();
    const e = email.trim().toLowerCase();
    const p = password.trim();

    if (!n || !e || !p) {
      Alert.alert("Error", "All fields required");
      return;
    }

    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) {
      Alert.alert("Error", "Enter a valid email");
      return;
    }

    if (p.length < 6) {
      Alert.alert("Error", "Password must be at least 6 characters");
      return;
    }

    try {
      setLoading(true);
      await register(n, e, p); // ✅ backend call happens inside store
      router.replace("/(tabs)");
    } catch (err: any) {
      console.error("register error", err);
      const msg = err?.response?.data?.message ?? err?.message ?? "Registration failed";

      if (!err?.response) {
        Alert.alert(
          "Network error",
          `Could not reach server at ${API_URL}. Please ensure the backend is running and reachable from your device (set EXPO_PUBLIC_API_URL if needed).\n\n${msg}`
        );
      } else {
        Alert.alert("Register Failed", msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: "center", padding: 20, backgroundColor: "#0f0f0f" }}>
      <Text style={{ color: "#fff", fontSize: 24 }}>Create account</Text>

      <TextInput
        placeholder="Name"
        placeholderTextColor="#888"
        value={name}
        onChangeText={setName}
        style={{ backgroundColor: "#1c1c1c", color: "#fff", padding: 12, marginTop: 10 }}
      />

      <TextInput
        placeholder="Email"
        placeholderTextColor="#888"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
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
        onPress={handleRegister}
        disabled={loading}
        style={{ backgroundColor: Colors.light.tint, padding: 14, marginTop: 20 }}
      >
        <Text style={{ color: Colors.light.background, textAlign: "center" }}>
          {loading ? "Creating..." : "Create account"}
        </Text>
      </FocusRing>

      <Link href="/login" style={{ color: Colors.light.muted, textAlign: "center", marginTop: 15 }}>
        Already have an account? Sign in
      </Link>
    </View>
  );
}
