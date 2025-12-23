import { useRouter } from "expo-router";
import { useState } from "react";
import {
    Alert,
    Text,
    TextInput,
    View,
} from "react-native";
import { FocusRing, XPBar } from "../../components";
import { Colors } from "../../constants/theme";
import { useAuthStore } from "../../store/authStore";
import { usePlaylistStore } from "../../store/playlistStore";

export default function Profile() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const streak = useAuthStore((s: any) => s.streak ?? 0);
  const router = useRouter();

  const playlists = usePlaylistStore((s) => s.playlists);
  const [newName, setNewName] = useState(user?.name || "");
  const [message, setMessage] = useState<string | null>(null);

  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: "#0f0f0f", padding: 20, justifyContent: "center" }}>
        <Text style={{ color: "#fff", fontSize: 22, textAlign: "center", marginBottom: 16 }}>Not signed in</Text>

        <FocusRing
          onPress={() => router.push('/login')}
          accessibilityRole="button"
          accessibilityLabel="go-to-login"
          style={{ backgroundColor: Colors.light.tint, padding: 14, borderRadius: 8, marginBottom: 12 }}
        >
          <Text style={{ color: Colors.light.background, textAlign: "center" }}>Login</Text>
        </FocusRing>

        <FocusRing
          onPress={() => router.push('/register')}
          accessibilityRole="button"
          accessibilityLabel="go-to-register"
          style={{ backgroundColor: Colors.light.card, padding: 14, borderRadius: 8 }}
        >
          <Text style={{ color: Colors.light.text, textAlign: "center" }}>Register</Text>
        </FocusRing>
      </View>
    );
  }

  /* ===== LEARNING PROGRESS ===== */
  const totalVideos = playlists.reduce(
    (total, playlist) => total + playlist.videosList.length,
    0
  );

  const watchedVideos = playlists.reduce(
    (total, playlist) =>
      total + playlist.videosList.filter((v) => v.watched).length,
    0
  );

  const progress =
    totalVideos === 0
      ? 0
      : Math.round((watchedVideos / totalVideos) * 100);

  const handleUpdateProfile = () => {
    if (!newName.trim()) {
      Alert.alert("Error", "Name cannot be empty");
      return;
    }
    updateProfile(newName.trim());
    setMessage("Profile updated");
    setTimeout(() => setMessage(null), 2500);
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#0f0f0f", padding: 20 }}>
      <View style={{ flexDirection: "row", alignItems: "center", marginTop: 6 }}>
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: Colors.light.tint,
            alignItems: "center",
            justifyContent: "center",
            marginRight: 12,
          }}
        >
          <Text style={{ color: Colors.light.background, fontSize: 28, fontWeight: "600" }}>
            {user.name?.[0]?.toUpperCase() ?? "U"}
          </Text>
        </View>

        <View>
          <Text style={{ color: "#fff", fontSize: 20 }}>{user.name}</Text>
          <Text style={{ color: "#aaa", marginTop: 4 }}>{user.email}</Text>
        </View>
      </View>

      <View style={{ marginTop: 14 }}>
        <Text style={{ color: "#aaa" }}>Playlists: {playlists.length}</Text>
        <Text style={{ color: "#aaa", marginTop: 4 }}>Videos: {totalVideos} • Watched: {watchedVideos}</Text>

        {/* visual progress bar using XPBar (uses watched / total) */}
        <View style={{ marginTop: 10 }}>
          <XPBar xp={watchedVideos} nextLevelXp={totalVideos || 1} />
        </View>

        <Text style={{ color: "#ffa500", marginTop: 8 }}>
          🔥 Learning Streak: {streak} days
        </Text>
      </View>

      {/* UPDATE NAME */}
      <TextInput
        placeholder="Update name"
        placeholderTextColor="#888"
        value={newName}
        onChangeText={setNewName}
        style={{
          backgroundColor: "#1c1c1c",
          color: "#fff",
          padding: 10,
          marginTop: 15,
          borderRadius: 8,
        }}
      />

      <FocusRing
        onPress={handleUpdateProfile}
        accessibilityRole="button"
        accessibilityLabel="update-profile"
        style={{
          backgroundColor: Colors.light.tint,
          padding: 12,
          marginTop: 10,
          borderRadius: 8,
        }}
      >
        <Text style={{ color: Colors.light.background, textAlign: "center" }}>
          Update Profile
        </Text>
      </FocusRing>

      {/* LOGOUT */}
      <FocusRing
        onPress={logout}
        accessibilityRole="button"
        accessibilityLabel="logout"
        style={{
          backgroundColor: Colors.light.card,
          padding: 14,
          marginTop: 30,
          borderRadius: 8,
        }}
      >
        <Text style={{ color: Colors.light.text, textAlign: "center" }}>
          Logout
        </Text>
      </FocusRing>

      {message ? (
        <Text style={{ color: "#7fffd4", marginTop: 8, textAlign: "center" }}>{message}</Text>
      ) : null}
    </View>
  );
}
