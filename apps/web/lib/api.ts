import axios, { AxiosInstance, AxiosError } from "axios";
import { env } from "@/env";

const api: AxiosInstance = axios.create({
  baseURL: env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const status = error.response?.status;
    const url = error.config?.url || "";

    // Routes that handle their own 401 errors
    const authRoutes = ["/auth/signup", "/auth/signin", "/auth/verify-code"];
    const shouldHandleOwnAuth = authRoutes.some((route) => url.includes(route));

    switch (status) {
      case 401:
        if (!shouldHandleOwnAuth && typeof window !== "undefined") {
          // Avoid redirect loop - don't redirect if already on auth pages
          const currentPath = window.location.pathname;
          const isOnAuthPage =
            currentPath === "/" || currentPath.startsWith("/auth/");

          if (!isOnAuthPage) {
            window.location.href = "/auth/signin";
          }
        }
        break;

      case 429:
        console.warn("Rate limit exceeded");
        break;

      case 500:
      case 502:
      case 503:
      case 504:
        console.error("Server error:", status);
        break;
    }

    return Promise.reject(error);
  },
);

export default api;
