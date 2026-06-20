import { ApiResponse } from "@/lib/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";

export async function fetchPortfolio() {
  const response = await fetch(`${API_BASE_URL}/portfolio`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Failed to load portfolio.");
  }
  return response.json();
}

export async function refreshIntelligence(): Promise<ApiResponse> {
  const response = await fetch(`${API_BASE_URL}/refresh-intelligence`, {
    method: "POST",
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("Failed to refresh intelligence.");
  }
  return response.json();
}
