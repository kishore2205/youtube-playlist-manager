import { useRouter } from "expo-router";
import { useState } from "react";
import {
    Alert,
    Image,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    View,
} from "react-native";
import { FocusRing } from "../../components";
import { Colors } from "../../constants/theme";
import API from "../../services/api";
import { usePlaylistStore } from "../../store/playlistStore";

export default function CreatePlaylist() {
    const router = useRouter();

    const addPlaylist = usePlaylistStore((s) => s.addPlaylist);
    const updatePlaylist = usePlaylistStore((s) => s.updatePlaylist);

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [thumbnail, setThumbnail] = useState("");
    const [tagsText, setTagsText] = useState("");
    const [isPrivate, setIsPrivate] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleCreate = async () => {
        if (!title || title.trim().length < 3) {
            Alert.alert("Error", "Please enter a title (at least 3 characters)");
            return;
        }

        const tags = tagsText
            .split(/[,#]/)
            .map((t) => t.trim())
            .filter(Boolean);

        const newPlaylist = {
            id: Date.now().toString(),
            title: title.trim(),
            description: description.trim(),
            thumbnail: thumbnail.trim(),
            private: isPrivate,
            tags,
        };

        try {
            setLoading(true);

            // Prefer creating playlists on the server. On success navigate to the details page which will
            // fetch full playlist data and store it via `setPlaylist`.
            const res = await API.post("/api/playlists", {
                title: newPlaylist.title,
                description: newPlaylist.description,
                thumbnail: newPlaylist.thumbnail,
                private: newPlaylist.private,
                tags: newPlaylist.tags,
            }).catch(() => null);

            if (res?.data?.id) {
                const remoteId = String(res.data.id);
                // navigate to the newly created playlist details — details page will fetch and set it
                router.replace(`/playlists/${remoteId}`);
                return;
            }

            // If backend unavailable, create a local-only playlist and navigate to its detail page
            const localId = newPlaylist.id;
            const localFull = {
                ...newPlaylist,
                videos: 0,
                videosList: [],
                tags: newPlaylist.tags ?? [],
                thumbnail: newPlaylist.thumbnail ?? "",
                // mark as local-only so other pages can decide how to treat it
                local: true,
            } as any;

            // store locally so details page can show it
            // using setPlaylist ensures it only lives in details when needed
            (updatePlaylist as any)(localId, localFull); // best-effort update if exists
            (addPlaylist as any)(localFull); // ensure it exists in the store for details

            Alert.alert("Offline", "Created locally. It will sync when you're online.");
            router.replace(`/playlists/${localId}`);
        } catch (err: any) {
            console.error('create playlist error', err);
            Alert.alert("Error", "Failed to create playlist");
        } finally {
            setLoading(false);
        }

    };

    return (
        <View style={styles.container}>
            <Text style={styles.header}>Create Playlist</Text>

            <TextInput
                placeholder="Playlist Title"
                placeholderTextColor={Colors.light.muted}
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                accessibilityLabel="playlist-title"
                accessibilityHint="Enter a short descriptive title for your playlist"
                returnKeyType="done"
            />

            <TextInput
                placeholder="Description"
                placeholderTextColor={Colors.light.muted}
                style={[styles.input, { height: 100 }]}
                multiline
                value={description}
                onChangeText={setDescription}
                accessibilityLabel="playlist-description"
                accessibilityHint="Optional description for the playlist"
                returnKeyType="default"
            />

            <TextInput
                placeholder="Thumbnail URL (optional)"
                placeholderTextColor={Colors.light.muted}
                style={styles.input}
                value={thumbnail}
                onChangeText={setThumbnail}
                accessibilityLabel="thumbnail-url"
                accessibilityHint="Optional URL for a playlist thumbnail"
                keyboardType="url"
                returnKeyType="done"
            />

            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                <Text style={{ color: Colors.light.text, marginRight: 8 }}>Private</Text>
                <Switch value={isPrivate} onValueChange={setIsPrivate} />
            </View>

            <TextInput
                placeholder="Tags (comma or # separated)"
                placeholderTextColor={Colors.light.muted}
                style={styles.input}
                value={tagsText}
                onChangeText={setTagsText}
                accessibilityLabel="playlist-tags"
                accessibilityHint="Add tags separated by commas or hash marks"
                returnKeyType="done"
            />

            {thumbnail ? (
                <View style={styles.previewCard}>
                    <Image source={{ uri: thumbnail }} style={styles.previewImage} />
                    <View style={{ flex: 1, paddingLeft: 12 }}>
                        <Text style={styles.previewTitle}>{title || 'Playlist preview'}</Text>
                        <Text style={styles.previewDesc} numberOfLines={2}>{description}</Text>
                        <View style={{ flexDirection: 'row', marginTop: 8 }}>
                            {tagsText.split(/[,#]/).map(t => t.trim()).filter(Boolean).slice(0, 5).map((t, i) => (
                                <View key={i} style={styles.tag}>
                                    <Text style={styles.tagText}>#{t}</Text>
                                </View>
                            ))}
                        </View>
                    </View>
                </View>
            ) : null}

            <FocusRing
                accessible
                accessibilityRole="button"
                accessibilityLabel="create-playlist"
                accessibilityHint="Creates a new playlist with the provided information"
                style={[styles.button, loading && { opacity: 0.6 }]}
                onPress={handleCreate}
                disabled={loading}
            >
                <Text style={styles.buttonText}>
                    {loading ? "Creating..." : "Create Playlist"}
                </Text>
            </FocusRing>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.background,
        padding: 16,
    },
    header: {
        color: Colors.light.text,
        fontSize: 22,
        marginBottom: 20,
        fontWeight: '700'
    },
    input: {
        backgroundColor: Colors.light.card,
        color: Colors.light.text,
        padding: 12,
        borderRadius: 12,
        marginBottom: 15,
    },
    button: {
        backgroundColor: Colors.light.tint,
        padding: 14,
        borderRadius: 12,
    },
    buttonText: {
        color: Colors.light.background,
        textAlign: 'center',
        fontSize: 16,
        fontWeight: '700',
    },
    previewCard: {
        flexDirection: 'row',
        backgroundColor: Colors.light.card,
        padding: 12,
        borderRadius: 12,
        marginBottom: 12,
        alignItems: 'center'
    },
    previewImage: { width: 110, height: 70, borderRadius: 8 },
    previewTitle: { color: Colors.light.text, fontWeight: '700' },
    previewDesc: { color: Colors.light.muted, marginTop: 4 },
    tag: {
        backgroundColor: Colors.light.tint,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 999,
        marginRight: 6,
    },
    tagText: { color: Colors.light.background, fontWeight: '700' }
});
