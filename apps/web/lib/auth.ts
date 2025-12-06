import { User, Session } from "@repo/shared/types/index";
import api from "./api";

export interface SessionResponse {
  session: Session;
  user: User;
  message: string;
}

export async function getSession(): Promise<SessionResponse | null> {
  try {
    const response = await api.get<SessionResponse>("/auth/me");

    if (!response.data?.user) {
      console.warn("Invalid session response structure");
      return null;
    }

    return response.data;
  } catch (error) {
    if (error && typeof error === "object" && "response" in error) {
      const axiosError = error as { response?: { status: number } };
      if (axiosError.response?.status !== 401) {
        console.error("Failed to fetch session:", error);
      }
    } else {
      console.error("Failed to fetch session:", error);
    }

    return null;
  }
}

export async function getServerSession(
  cookieHeader: string,
): Promise<SessionResponse | null> {
  try {
    const response = await api.get<SessionResponse>("/auth/me", {
      headers: { Cookie: cookieHeader },
    });

    if (!response.data?.user) {
      return null;
    }

    return response.data;
  } catch (error) {
    if (error && typeof error === "object" && "response" in error) {
      const axiosError = error as { response?: { status: number } };
      if (axiosError.response?.status !== 401) {
        console.error("Failed to fetch session:", error);
      }
    }
    return null;
  }
}
