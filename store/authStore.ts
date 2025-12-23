import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import API from "../services/api";

/* =======================
   TYPES
======================= */
export type User = {
  id: string;
  name: string;
  email: string;
};

type AuthState = {
  user: User | null;
  token: string | null;
  isLoggedIn: boolean;

  /* 🔥 STREAK */
  streak: number;
  lastActiveDate: string | null;

  /* ACTIONS */
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  updateProfile: (name: string) => void;
  updateStreak: () => void;
};

/* =======================
   STORE
======================= */
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoggedIn: false,

      streak: 0,
      lastActiveDate: null,

      /* 🔐 LOGIN */
      login: async (email, password) => {
        try {
          const res = await API.post("/auth/login", { email, password });

          // tolerate different token shape names
          const token = res.data?.access_token ?? res.data?.token ?? res.data?.accessToken ?? null;

          if (!token) {
            throw new Error(res?.data?.message ?? "Login failed");
          }

          set({
            token,
            user: {
              id: Date.now().toString(),
              name: email.split("@")[0],
              email,
            },
            isLoggedIn: true,
          });

          // ensure persisted storage contains the latest state so interceptors can read it immediately
          try {
            const toStore = { state: get() };
            await AsyncStorage.setItem("auth-storage", JSON.stringify(toStore));
          } catch (err) {
            // non-blocking
            console.warn("Failed to persist auth immediately", err);
          }

          get().updateStreak();
        } catch (err: any) {
          console.error("login error", err);
          // normalize server message
          const msg = err?.response?.data?.message ?? err?.message ?? "Login failed";
          throw new Error(msg);
        }
      },

      /* 📝 REGISTER */
      register: async (name, email, password) => {
        try {
          await API.post("/auth/register", { name, email, password });
          await get().login(email, password);
        } catch (err: any) {
          console.error("register error", err);
          const msg = err?.response?.data?.message ?? err?.message ?? "Registration failed";
          throw new Error(msg);
        }
      },


      /* 🚪 LOGOUT */
      logout: () => {
        set({
          user: null,
          token: null,
          isLoggedIn: false,
          streak: 0,
          lastActiveDate: null,
        });
        // clear persisted storage immediately
        AsyncStorage.removeItem("auth-storage").catch(() => {});
      },

      /* 👤 UPDATE PROFILE */
      updateProfile: (name) =>
        set((state) => ({
          user: state.user ? { ...state.user, name } : null,
        })),

      /* 🔥 DAILY STREAK */
      updateStreak: () =>
        set((state) => {
          const today = new Date().toDateString();

          if (state.lastActiveDate === today) {
            return state;
          }

          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);

          const isConsecutive =
            state.lastActiveDate === yesterday.toDateString();

          return {
            streak: isConsecutive ? state.streak + 1 : 1,
            lastActiveDate: today,
          };
        }),
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
