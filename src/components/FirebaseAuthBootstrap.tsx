"use client";

import { useEffect } from "react";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";

// Renders nothing — just triggers the anonymous sign-in once per page load,
// before any component tries to read/write Firestore.
export function FirebaseAuthBootstrap() {
  useEffect(() => {
    ensureAnonymousAuth();
  }, []);

  return null;
}
