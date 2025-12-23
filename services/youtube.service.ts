import axios from "axios";
import API from "./api";

const API_KEY = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;
const BASE_URL = "https://www.googleapis.com/youtube/v3";

export const searchYouTube = async (query: string) => {
  const res = await axios.get(`${BASE_URL}/search`, {
    params: {
      part: "snippet",
      q: query,
      maxResults: 10,
      type: "video",
      key: API_KEY,
    },
  });

  return res.data.items;
};

export const getVideoDetails = async (videoId: string) => {
  const res = await axios.get(`${BASE_URL}/videos`, {
    params: {
      part: 'snippet,contentDetails',
      id: videoId,
      key: API_KEY,
    },
  });

  return (res.data.items && res.data.items[0]) || null;
};

export const fetchPlaylists = async () => {
  const res = await API.get("/api/playlists");
  return res.data;
};
