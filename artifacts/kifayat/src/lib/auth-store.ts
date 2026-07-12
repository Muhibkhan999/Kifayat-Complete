import { useEffect, useState } from "react";
import { api, type ApiUser } from "./api";

type AuthState = { user: ApiUser | null; loading: boolean };

let listeners = new Set<(s: AuthState) => void>();
let state: AuthState = { user: null, loading: true };
let initialized = false;

function emit() {
  listeners.forEach((l) => l(state));
}

function init() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  api.get<{ success: boolean; user: ApiUser }>("/auth/me")
    .then(({ user }) => {
      state = { user, loading: false };
      emit();
    })
    .catch(() => {
      state = { user: null, loading: false };
      emit();
    });
}

export function setUser(user: ApiUser | null) {
  state = { user, loading: false };
  emit();
}

export function useAuth() {
  const [s, setS] = useState<AuthState>(state);
  useEffect(() => {
    init();
    listeners.add(setS);
    setS(state);
    return () => { listeners.delete(setS); };
  }, []);
  return s;
}

export async function signOut() {
  try {
    await api.post("/auth/logout");
  } finally {
    state = { user: null, loading: false };
    emit();
  }
}
