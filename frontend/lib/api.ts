import axios from "axios";
import type { AxiosAdapter, AxiosResponse } from "axios";
import { getSession } from "next-auth/react";
import { demoCharacters, demoGeneratedResult, demoResults } from "@/lib/demo-data";

export const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const demoAdapter: AxiosAdapter = async (config) => {
  const method = (config.method ?? "get").toLowerCase();
  const url = config.url ?? "";
  const path = url.replace(apiBaseUrl, "").split("?")[0];

  let data: unknown = { ok: true };

  if (method === "get" && path === "/characters") {
    data = { items: demoCharacters, total: demoCharacters.length };
  } else if (method === "get" && path.startsWith("/characters/")) {
    const id = path.split("/").at(-1);
    data = demoCharacters.find((character) => character.id === id) ?? demoCharacters[0];
  } else if (method === "get" && path === "/results") {
    data = { items: demoResults, total: demoResults.length };
  } else if (method === "post" && path === "/upload") {
    data = { file_ids: [{ s3_key: "demo/reference-image.jpg" }] };
  } else if (method === "post" && path === "/generate") {
    data = { job_id: `demo-${Date.now()}` };
  } else if (method === "get" && path.startsWith("/jobs/")) {
    data = { status: "done", result: demoGeneratedResult };
  }

  const response: AxiosResponse = {
    data,
    status: 200,
    statusText: "OK",
    headers: {},
    config,
  };

  return response;
};

export const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 30_000,
  adapter: isDemoMode ? demoAdapter : undefined,
});

// Attach JWT from NextAuth session on every request
api.interceptors.request.use(async (config) => {
  const session = (await getSession()) as { accessToken?: string } | null;
  if (session?.accessToken) {
    config.headers.Authorization = `Bearer ${session.accessToken}`;
  }
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      window.location.href = "/auth/signin";
    }
    return Promise.reject(err);
  }
);
