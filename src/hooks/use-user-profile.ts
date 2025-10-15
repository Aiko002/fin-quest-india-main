import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { doc, onSnapshot } from "firebase/firestore";
import { onAuthStateChanged, type User } from "firebase/auth";

export type UserProfile = {
  uid: string;
  name: string;
  age: number | null;
  focusArea: string;
  email: string | null;
  photoURL: string | null;
  xp: number;
  level: number;
  completedLessons: Record<string, boolean>;
  completedQuizzes: Record<string, boolean>;
};

export function useUserProfile() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setLoading(false);
      }
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    const ref = doc(db, "profiles", user.uid);
    const unsubProfile = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        const data = snap.data() as Partial<UserProfile>;
        setProfile({
          uid: user.uid,
          name: data.name as string,
          age: (data.age as number) ?? null,
          focusArea: (data.focusArea as string) ?? "stocks",
          email: (data.email as string) ?? user.email ?? null,
          photoURL: (data.photoURL as string) ?? user.photoURL ?? null,
          xp: typeof data.xp === "number" ? data.xp : 0,
          level: typeof data.level === "number" ? data.level : 0,
          completedLessons: (data.completedLessons as Record<string, boolean>) ?? {},
          completedQuizzes: (data.completedQuizzes as Record<string, boolean>) ?? {},
        });
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return () => unsubProfile();
  }, [user]);

  return { profile, user, loading } as const;
}


