import { db } from "@/lib/firebase";
import { doc, runTransaction, serverTimestamp } from "firebase/firestore";

export type LevelProgress = {
  level: number;
  currentLevelXp: number; // XP accumulated within current level
  nextLevelXp: number; // XP needed to reach next level from 0
  progressPercent: number; // 0-100
};

// Simple level curve: 0 -> 0 XP, each level requires +500 XP
// You can tweak this later to be exponential if needed
export function computeLevelForXp(totalXp: number): number {
  if (!Number.isFinite(totalXp) || totalXp < 0) return 0;
  return Math.floor(totalXp / 500);
}

export function getLevelProgress(totalXp: number): LevelProgress {
  const level = computeLevelForXp(totalXp);
  const levelBaseXp = level * 500;
  const nextLevelBaseXp = (level + 1) * 500;
  const currentLevelXp = Math.max(0, totalXp - levelBaseXp);
  const nextLevelXp = nextLevelBaseXp - levelBaseXp; // always 500 in this model
  const progressPercent = Math.min(100, Math.round((currentLevelXp / nextLevelXp) * 100));
  return { level, currentLevelXp, nextLevelXp, progressPercent };
}

export async function awardLessonCompletion(params: {
  uid: string;
  moduleId: string;
  lessonId: string;
  xpAward: number;
}) {
  const { uid, moduleId, lessonId, xpAward } = params;
  const profileRef = doc(db, "profiles", uid);
  const lessonKey = `${moduleId}:${lessonId}`;

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(profileRef);
    if (!snap.exists()) {
      throw new Error("Profile not found");
    }
    const data = snap.data() as any;
    const completedLessons = { ...(data.completedLessons ?? {}) } as Record<string, boolean>;

    if (completedLessons[lessonKey]) {
      // already completed, nothing to do
      return;
    }

    const currentXp = typeof data.xp === "number" ? data.xp : 0;
    const newXp = currentXp + (Number.isFinite(xpAward) ? xpAward : 0);
    const newLevel = computeLevelForXp(newXp);

    completedLessons[lessonKey] = true;

    tx.update(profileRef, {
      xp: newXp,
      level: newLevel,
      completedLessons,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function awardQuizCompletion(params: {
  uid: string;
  moduleId: string;
  lessonId: string;
  xpAward: number;
}) {
  const { uid, moduleId, lessonId, xpAward } = params;
  const profileRef = doc(db, "profiles", uid);
  const quizKey = `${moduleId}:${lessonId}`;

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(profileRef);
    if (!snap.exists()) {
      throw new Error("Profile not found");
    }
    const data = snap.data() as any;
    const completedQuizzes = { ...(data.completedQuizzes ?? {}) } as Record<string, boolean>;

    if (completedQuizzes[quizKey]) {
      return;
    }

    const currentXp = typeof data.xp === "number" ? data.xp : 0;
    const newXp = currentXp + (Number.isFinite(xpAward) ? xpAward : 0);
    const newLevel = computeLevelForXp(newXp);

    completedQuizzes[quizKey] = true;

    tx.update(profileRef, {
      xp: newXp,
      level: newLevel,
      completedQuizzes,
      updatedAt: serverTimestamp(),
    });
  });
}
