import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";


/* =======================
   TYPES
======================= */
export type Note = {
  id: string;
  timestamp: string; // "02:15"
  text: string;
};

export type Reminder = {
  id: string;
  playlistId: string;
  videoId: string;
  title: string;
  body: string;
  scheduledAt: string; // ISO string
  notificationId?: string | null; // id returned by native scheduler (expo-notifications)
};

export type Video = {
  id: string;       // YouTube videoId
  title: string;
  url: string;
  watched: boolean;
  notes: Note[];
  thumbnail?: string;
  progress?: number; // 0-100
};

export type Playlist = {
  id: string;
  // remoteId is the backend-assigned id if available
  remoteId?: string;
  title: string;
  description: string;
  thumbnail?: string;
  private?: boolean;
  tags?: string[];

  videos: number;      // total count
  videosList: Video[];
};

/* =======================
   STORE TYPE
======================= */
type PlaylistState = {
  playlists: Playlist[];
  reminders: Reminder[];

  addPlaylist: (playlist: Playlist) => void;
  updatePlaylist: (playlistId: string, updates: Partial<Playlist>) => void;
  addVideo: (playlistId: string, video: Video) => void;
  toggleWatched: (playlistId: string, videoId: string) => void;
  markAllWatched: (playlistId: string) => void;
  markAllUnwatched: (playlistId: string) => void;
  addNote: (playlistId: string, videoId: string, note: Note) => void;
  removePlaylist: (playlistId: string) => void;

  addReminder: (reminder: Reminder) => void;
  removeReminder: (reminderId: string) => void;
};

/* =======================
   STORE IMPLEMENTATION
======================= */
export const usePlaylistStore = create<PlaylistState>()(
  persist(
    (set) => ({

  playlists: [],
  reminders: [],

  /* CREATE PLAYLIST */
  addPlaylist: (playlist: Playlist) =>
    set((state) => ({
      playlists: [
        ...state.playlists,
        {
          ...playlist,
          thumbnail: playlist.thumbnail ?? "",
          private: playlist.private ?? false,
          tags: playlist.tags ?? [],
          remoteId: playlist.remoteId ?? undefined,
          videos: 0,
          videosList: [],
        },
      ],
    })),


  updatePlaylist: (playlistId: string, updates: Partial<Playlist>) =>
    set((state) => ({
      playlists: state.playlists.map((p) => (p.id === playlistId ? { ...p, ...updates } : p)),
    })),


  /* ADD REMINDER */
  addReminder: (reminder: Reminder) =>
    set((state) => ({
      reminders: [...state.reminders, reminder],
    })),

  removeReminder: (reminderId: string) =>
    set((state) => ({
      reminders: state.reminders.filter((r) => r.id !== reminderId),
    })),



  /* ADD VIDEO */
  addVideo: (playlistId: string, video: Video) =>
    set((state) => ({
      playlists: state.playlists.map((p) =>
        p.id === playlistId
          ? {
              ...p,
              videos: p.videos + 1,
              videosList: [
                ...p.videosList,
                {
                  ...video,
                  notes: video.notes ?? [], // ensure notes initialized
                  thumbnail: video.thumbnail ?? "",
                  progress: video.progress ?? 0,
                  watched: video.watched ?? false,
                },
              ],
            }
          : p
      ),
    })),

  /* TOGGLE WATCHED STATUS */
  toggleWatched: (playlistId: string, videoId: string) =>
    set((state) => ({
      playlists: state.playlists.map((p) =>
        p.id === playlistId
          ? {
              ...p,
              videosList: p.videosList.map((v) =>
                v.id === videoId
                  ? { ...v, watched: !v.watched }
                  : v
              ),
            }
          : p
      ),
    })),

  markAllWatched: (playlistId: string) =>
    set((state) => ({
      playlists: state.playlists.map((p) =>
        p.id === playlistId
          ? { ...p, videosList: p.videosList.map((v) => ({ ...v, watched: true })) }
          : p
      ),
    })),

  markAllUnwatched: (playlistId: string) =>
    set((state) => ({
      playlists: state.playlists.map((p) =>
        p.id === playlistId
          ? { ...p, videosList: p.videosList.map((v) => ({ ...v, watched: false })) }
          : p
      ),
    })),
    

  /* ADD NOTE TO VIDEO */
  addNote: (playlistId: string, videoId: string, note: Note) =>
    set((state) => ({
      playlists: state.playlists.map((p) =>
        p.id === playlistId
          ? {
              ...p,
              videosList: p.videosList.map((v) =>
                v.id === videoId
                  ? { ...v, notes: [...v.notes, note] }
                  : v
              ),
            }
          : p
      ),
    })),

  /* REMOVE PLAYLIST */
  removePlaylist: (playlistId: string) =>
    set((state) => ({
      playlists: state.playlists.filter((p) => p.id !== playlistId),
    })),
  
}),
    {
      name: "playlist-storage",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
