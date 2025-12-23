import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  FlatList,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import YoutubePlayer from "react-native-youtube-iframe";
import { FocusRing } from "../../components";
import { Colors } from "../../constants/theme";
import { Note, usePlaylistStore } from "../../store/playlistStore";
import { showAlert } from "../../utils/alerts";

/* =======================
   VIDEO PLAYER SCREEN
======================= */
export default function VideoPlayerScreen() {
  /* ROUTE PARAMS */
  const { playlistId, videoId } = useLocalSearchParams<{
    playlistId?: string;
    videoId?: string;
  }>();

  const playlists = usePlaylistStore((s) => s.playlists);
  const toggleWatched = usePlaylistStore((s) => s.toggleWatched);
  const addNote = usePlaylistStore((s) => s.addNote);

  // reminders from store
  const reminders = usePlaylistStore((s) => s.reminders);
  const addReminder = usePlaylistStore((s) => s.addReminder);
  const removeReminder = usePlaylistStore((s) => s.removeReminder);

  /* NOTE STATE (hooks must be at top-level) */
  const [noteText, setNoteText] = useState("");
  const [timestamp, setTimestamp] = useState("");
  const [playing, setPlaying] = useState(true);
  const [scheduledMessage, setScheduledMessage] = useState<string | null>(null);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [dateInput, setDateInput] = useState("");
  const [timeInput, setTimeInput] = useState("");

  if (!playlistId || !videoId) {
    return <Text style={{ color: Colors.light.text }}>Invalid video</Text>;
  }

  const playlist = playlists.find((p) => p.id === playlistId);
  const video = playlist?.videosList.find((v) => v.id === videoId);

  if (!video) {
    return <Text style={{ color: Colors.light.text }}>Video not found</Text>;
  }

  /* EXTRACT YOUTUBE ID (prefer store id, fallback to parsing URL) */
  const youtubeId =
    video.id ||
    (video.url.includes("v=")
      ? video.url.split("v=")[1].split("&")[0]
      : video.url.split("/").pop() || "");
  // sanitize id for embed usage (only allow safe YouTube id chars)
  let safeYoutubeId = "";
  try {
    safeYoutubeId = String(youtubeId ?? "").replace(/[^a-zA-Z0-9_-]/g, "");
  } catch {
    // fallback to empty id on unexpected input
    safeYoutubeId = "";
  }

  const saveNote = () => {
    if (!noteText || !timestamp) return;

    const newNote: Note = {
      id: Date.now().toString(),
      timestamp,
      text: noteText,
    };

    addNote(playlistId, video.id, newNote);
    setNoteText("");
    setTimestamp("");
  };

  // Schedule a reminder after `seconds` seconds. Uses Web Notification API on web, expo-notifications on native.
  const scheduleInSeconds = async (seconds: number, title: string, body: string): Promise<string | null> => {
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && "Notification" in window) {
        try {
          const permission = await Notification.requestPermission();
          if (permission === "granted") {
            // show immediate notification (web cannot schedule reliably without service workers)
            // we simulate scheduling by showing and informing the user
            new Notification(title, { body });
            setScheduledMessage(`Showing notification now (web cannot schedule background reminders reliably).`);
            return null;
          } else {
            showAlert("Permission required", "Enable notifications in your browser settings.");
            return null;
          }
        } catch {
          showAlert("Error", "Notifications are not available in this browser.");
          return null;
        }
      } else {
        showAlert("Not supported", "Notifications not available on this platform.");
        return null;
      }
    }

    try {
      // Dynamically import so builds don't break when the package is not installed.
      // eslint-disable-next-line import/no-unresolved
      const Notifications = (await import('expo-notifications')) as any;

      const perm = await Notifications.requestPermissionsAsync?.();
      const granted = perm?.granted ?? perm?.status === "granted";

      if (!granted) {
        showAlert("Permission required", "Please enable notifications in your system settings.");
        return null;
      }

      const id = await Notifications.scheduleNotificationAsync({
        content: { title, body },
        trigger: { seconds },
      });

      setScheduledMessage(`Reminder scheduled (${Math.round(seconds / 60)} minutes from now).`);
      showAlert("Reminder scheduled", "You will be notified.");
      return id; 
    } catch {
      showAlert("Error", "Failed to schedule reminder. Install and configure expo-notifications.");
      return null;
    }
  };

  // Schedule at tomorrow's hour/minute
  const scheduleTomorrow = async (hour: number, minute: number, title: string, body: string) => {
    const now = new Date();
    const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, hour, minute, 0);
    const seconds = Math.max(1, Math.round((target.getTime() - now.getTime()) / 1000));
    const id = await scheduleInSeconds(seconds, title, body);

    if (id) {
      const reminder = {
        id: Date.now().toString(),
        playlistId,
        videoId: video.id,
        title,
        body,
        scheduledAt: new Date(Date.now() + seconds * 1000).toISOString(),
        notificationId: id,
      };
      addReminder(reminder);
    }
  };

  return (
    <View style={styles.container}>
      {/* PLAYER */}
      {Platform.OS === "web" ? (
        safeYoutubeId ? (
          <View style={{ marginBottom: 10 }}>
            <WebView
              originWhitelist={["*"]}
              source={{ uri: `https://www.youtube.com/embed/${safeYoutubeId}?rel=0&autoplay=1` }}
              style={{ height: 220, width: "100%" }}
              onError={() => showAlert("Playback error", "Failed to load embedded video")}
            />
          </View>
        ) : (
          <Text style={{ color: Colors.light.text, marginBottom: 10 }}>
            Invalid video URL / ID
          </Text>
        )
      ) : safeYoutubeId ? (
        <YoutubePlayer
          height={220}
          play={playing}
          videoId={safeYoutubeId}
          onChangeState={(state: string) => {
            if (state === "ended") setPlaying(false);
          }}
          onError={(e: unknown) => {
            showAlert("Playback error", e);
          }}
        />
      ) : (
        <Text style={{ color: "#fff", marginBottom: 10 }}>
          Invalid video URL / ID
        </Text>
      )}

      <Text style={styles.title}>{video.title}</Text>

      <FocusRing
        accessible
        accessibilityRole="button"
        accessibilityLabel={video.watched ? 'mark-unwatched' : 'mark-watched'}
        accessibilityHint="Toggles watched status for this video"
        style={styles.button}
        onPress={() => toggleWatched(playlistId, video.id)}
      >
        <Text style={styles.buttonText}>
          {video.watched ? "Mark Unwatched" : "Mark Watched"}
        </Text>
      </FocusRing>

      {/* NOTES */}
      <Text style={{ color: Colors.light.text, marginTop: 15 }}>Add Note</Text>

      <TextInput
        placeholder="Timestamp (e.g. 02:15)"
        placeholderTextColor={Colors.light.muted}
        style={styles.input}
        value={timestamp}
        onChangeText={setTimestamp}
        accessibilityLabel="note-timestamp"
        accessibilityHint="Enter the timestamp for the note, like 02:15"
        keyboardType="default"
      />

      <TextInput
        placeholder="Note text"
        placeholderTextColor="#888"
        style={[styles.input, { height: 60 }]}
        multiline
        value={noteText}
        onChangeText={setNoteText}
        accessibilityLabel="note-text"
        accessibilityHint="Enter your note for this timestamp"
      />

      <FocusRing
        accessible
        accessibilityRole="button"
        accessibilityLabel="save-note"
        accessibilityHint="Save the current note"
        style={styles.button}
        onPress={saveNote}
      >
        <Text style={styles.buttonText}>Save Note</Text>
      </FocusRing>

      {/* REMINDERS */}
      <View style={{ marginTop: 16 }}>
        <Text style={{ color: Colors.light.text, fontWeight: '600', marginBottom: 8 }}>Reminders</Text>
        <View style={{ flexDirection: 'row' }}>
          <FocusRing
            accessible
            accessibilityRole="button"
            accessibilityLabel="reminder-1-hour"
            accessibilityHint="Schedule a reminder in one hour"
            style={[styles.smallButton]}
            onPress={async () => {
              const id = await scheduleInSeconds(60 * 60, `Reminder: ${video.title}`, `Reminder to continue ${video.title}`);
              if (id) {
                addReminder({
                  id: Date.now().toString(),
                  playlistId,
                  videoId: video.id,
                  title: `Reminder: ${video.title}`,
                  body: `Reminder to continue ${video.title}`,
                  scheduledAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
                  notificationId: id,
                });
              }
            }}
          >
            <Text style={styles.smallButtonText}>In 1 hour</Text>
          </FocusRing>

          <FocusRing
            style={[styles.smallButton]}
            onPress={() => scheduleTomorrow(9, 0, `Reminder: ${video.title}`, `Watch ${video.title} today`)}
          >
            <Text style={styles.smallButtonText}>Tomorrow 9 AM</Text>
          </FocusRing>

          <FocusRing style={[styles.smallButton]} onPress={() => setShowCustomModal(true)}>
            <Text style={styles.smallButtonText}>Custom</Text>
          </FocusRing>
        </View>

        {scheduledMessage ? (
          <Text style={{ color: Colors.light.muted, marginTop: 8 }}>{scheduledMessage}</Text>
        ) : null}

        {/* PENDING REMINDERS */}
        <View style={{ marginTop: 12 }}>
          <Text style={{ color: Colors.light.muted, marginBottom: 8 }}>Pending</Text>
          {reminders.filter(r => r.videoId === video.id).map(r => (
            <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
              <Text style={{ color: Colors.light.text, flex: 1 }}>{new Date(r.scheduledAt).toLocaleString()} - {r.title}</Text>
              <FocusRing accessible accessibilityRole="button" accessibilityLabel={`cancel-reminder-${r.id}`} accessibilityHint="Cancel this scheduled reminder" onPress={async () => {
                // cancel on native
                try {
                  // eslint-disable-next-line import/no-unresolved
                  const Notifications = (await import('expo-notifications')) as any;
                  if (r.notificationId) {
                    await Notifications.cancelScheduledNotificationAsync(r.notificationId);
                  }
                } catch {
                  // ignore
                }
                removeReminder(r.id);
              }} style={[styles.smallButton, { backgroundColor: '#ddd' }]}> 
                <Text style={{ color: '#111', fontWeight: '600' }}>Cancel</Text>
              </FocusRing>
            </View>
          ))}
        </View>
      </View>

      <FlatList
        data={video.notes ?? []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.noteCard}>
            <Text style={{ color: Colors.light.tint }}>{item.timestamp}</Text>
            <Text style={{ color: Colors.light.text }}>{item.text}</Text>
          </View>
        )}
      />

      {/* CUSTOM SCHEDULE MODAL */}
      <Modal visible={showCustomModal} transparent animationType="slide">
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.4)' }}>
          <View style={{ width: '90%', backgroundColor: Colors.light.background, padding: 16, borderRadius: 12 }}>
            <Text style={{ color: Colors.light.text, fontWeight: '600', marginBottom: 8 }}>Custom reminder</Text>

            <TextInput placeholder="Date (YYYY-MM-DD)" placeholderTextColor={Colors.light.muted} style={styles.input} value={dateInput} onChangeText={setDateInput} />
            <TextInput placeholder="Time (HH:MM 24h)" placeholderTextColor={Colors.light.muted} style={styles.input} value={timeInput} onChangeText={setTimeInput} />

            <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
              <FocusRing style={[styles.smallButton, { backgroundColor: '#eee' }]} onPress={() => setShowCustomModal(false)}>
                <Text style={{ color: '#111', fontWeight: '600' }}>Cancel</Text>
              </FocusRing>

              <FocusRing style={styles.smallButton} onPress={async () => {
                // parse date + time
                try {
                  const dt = new Date(`${dateInput}T${timeInput}:00`);
                  if (isNaN(dt.getTime())) throw new Error('Invalid date');
                  const seconds = Math.max(1, Math.round((dt.getTime() - Date.now()) / 1000));
                  const id = await scheduleInSeconds(seconds, `Reminder: ${video.title}`, `Reminder to watch ${video.title}`);
                  if (id) {
                    addReminder({
                      id: Date.now().toString(),
                      playlistId,
                      videoId: video.id,
                      title: `Reminder: ${video.title}`,
                      body: `Reminder to watch ${video.title}`,
                      scheduledAt: dt.toISOString(),
                      notificationId: id,
                    });
                  }
                } catch {
                  showAlert('Invalid', 'Please enter a valid date and time');
                }
                setShowCustomModal(false);
              }}>
                <Text style={styles.smallButtonText}>Schedule</Text>
              </FocusRing>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/* =======================
   STYLES
======================= */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
    padding: 16,
  },
  title: {
    color: Colors.light.text,
    marginVertical: 10,
    fontWeight: '700',
  },
  button: {
    backgroundColor: Colors.light.tint,
    padding: 14,
    borderRadius: 8,
    marginTop: 10,
  },
  buttonText: {
    color: Colors.light.background,
    textAlign: "center",
    fontWeight: '600',
  },
  input: {
    backgroundColor: Colors.light.card,
    color: Colors.light.text,
    padding: 10,
    borderRadius: 8,
    marginVertical: 6,
  },
  noteCard: {
    backgroundColor: Colors.light.card,
    padding: 10,
    borderRadius: 8,
    marginTop: 8,
  },
  smallButton: {
    backgroundColor: Colors.light.tint,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginRight: 8,
  },
  smallButtonText: {
    color: Colors.light.background,
    fontWeight: '600',
  },
});
