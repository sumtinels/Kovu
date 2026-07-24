import {onSchedule} from "firebase-functions/v2/scheduler";
import {initializeApp} from "firebase-admin/app";
import {getFirestore} from "firebase-admin/firestore";
import {getMessaging} from "firebase-admin/messaging";

initializeApp();

/**
 * Returns the current time as a zero-padded "HH:MM" string, for matching
 * against a habit's stored reminderTime.
 * @return {string} the current time as "HH:MM"
 */
function currentHHMM(): string {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

// Mirrors src/lib/appDate.ts's client-side rule: Kovu's "day" rolls over at
// this hour local time (Asia/Kolkata here — Cloud Functions run in UTC
// internally regardless of the schedule's timeZone, so this has to compute
// the IST wall-clock date explicitly rather than using new Date() directly).
const DAY_START_HOUR = 3;

/**
 * Returns the current app-day (Asia/Kolkata, DAY_START_HOUR cutoff) as an
 * ISO "YYYY-MM-DD" string.
 * @return {string} the current app-day as "YYYY-MM-DD"
 */
function todayIsoDate(): string {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "0";
  const hour = Number(get("hour")) % 24;
  const dateStr = `${get("year")}-${get("month")}-${get("day")}`;

  if (hour >= DAY_START_HOUR) return dateStr;

  const effective = new Date(`${dateStr}T00:00:00Z`);
  effective.setUTCDate(effective.getUTCDate() - 1);
  return effective.toISOString().slice(0, 10);
}

// Runs every minute; fires a reminder for any habit whose reminderTime
// matches now.
export const sendHabitReminders = onSchedule(
  {schedule: "every 1 minutes", timeZone: "Asia/Kolkata"},
  async () => {
    const db = getFirestore();
    const nowHHMM = currentHHMM();

    const habitsSnap = await db
      .collection("habits")
      .where("reminderTime", "==", nowHHMM)
      .get();

    if (habitsSnap.empty) return;

    const tokensSnap = await db.collection("deviceTokens").get();
    const tokens = tokensSnap.docs.map((d) => d.id);
    if (tokens.length === 0) return;

    for (const habitDoc of habitsSnap.docs) {
      const habit = habitDoc.data();
      await getMessaging().sendEachForMulticast({
        tokens,
        notification: {
          title: "Habit reminder",
          body: `Time for: ${habit.name}`,
        },
      });
    }
  }
);

// Runs once at 8pm server time; nudges only if habits are still outstanding
// today.
export const sendEndOfDayNudge = onSchedule(
  {schedule: "0 20 * * *", timeZone: "Asia/Kolkata"},
  async () => {
    const db = getFirestore();
    const today = todayIsoDate();

    const checkInsQuery = db
      .collection("checkIns")
      .where("date", "==", today)
      .where("completed", "==", true);

    const [habitsSnap, checkInsSnap] = await Promise.all([
      db.collection("habits").get(),
      checkInsQuery.get(),
    ]);

    const checkedInHabitIds = new Set(
      checkInsSnap.docs.map((d) => d.data().habitId),
    );
    const outstandingCount = habitsSnap.docs.filter(
      (d) => !checkedInHabitIds.has(d.id),
    ).length;
    if (outstandingCount === 0) return;

    const tokensSnap = await db.collection("deviceTokens").get();
    const tokens = tokensSnap.docs.map((d) => d.id);
    if (tokens.length === 0) return;

    await getMessaging().sendEachForMulticast({
      tokens,
      notification: {
        title: "A few habits are still open today",
        body: `${outstandingCount} habit(s) left — small steps still count.`,
      },
    });
  }
);
