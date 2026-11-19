/**
 * Planor Backup & Sync Engine
 * - Full JSON data export/import for disaster recovery
 * - RFC 5545 iCalendar (.ics) export & import for Apple, Google, Naver Calendar interoperability
 * - Auto Daily Backup: automatically persists full snapshots without requiring user action
 */

export const STORAGE_KEYS = [
  "planor-daily-checklist-v1",
  "planor-v2-events",
  "planor-v2-study",
  "planor-v2-study-phase",
  "planor-v2-timer-mode",
  "planor-v2-subjects",
  "planor-user-notes",
  "planor-active-media",
  "planor-music-vol",
  "planor-theme-mode",
  "planor-accent-color",
  "planor-bg-tone",
  "planor-font-family",
  "planor-lang",
];

/**
 * Exports all Planor data as a clean JSON backup file
 */
export function exportBackup() {
  try {
    const data = {
      version: 2,
      exportDate: new Date().toISOString(),
      appName: "Planor",
      payload: {},
    };

    STORAGE_KEYS.forEach((key) => {
      const val = localStorage.getItem(key);
      if (val !== null) {
        try {
          data.payload[key] = JSON.parse(val);
        } catch {
          data.payload[key] = val;
        }
      }
    });

    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const dateStr = new Date().toISOString().slice(0, 10);

    const a = document.createElement("a");
    a.href = url;
    a.download = `planor-backup-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    // Save last backup date to track user security
    localStorage.setItem("planor-last-backup-date", new Date().toISOString());

    return { success: true };
  } catch (err) {
    console.error("Backup export failed:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Imports a JSON backup file and restores data safely
 */
export function importBackup(file) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error("파일이 선택되지 않았습니다."));

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const data = JSON.parse(text);

        if (!data || typeof data !== "object") {
          throw new Error("유효하지 않은 백업 파일 형식입니다.");
        }

        const payload = data.payload || data;
        let restoredCount = 0;

        Object.keys(payload).forEach((key) => {
          if (STORAGE_KEYS.includes(key) || key.startsWith("planor-")) {
            const val = payload[key];
            const toStore = typeof val === "string" ? val : JSON.stringify(val);
            localStorage.setItem(key, toStore);
            restoredCount++;
          }
        });

        resolve({ success: true, count: restoredCount });
      } catch (err) {
        reject(new Error("백업 파일을 읽는 중 오류가 발생했습니다: " + err.message));
      }
    };
    reader.onerror = () => reject(new Error("파일 읽기 실패"));
    reader.readAsText(file);
  });
}

/**
 * Exports Planor calendar events to standard .ics (iCalendar) format
 * Compatible with Apple Calendar, Google Calendar, Naver Calendar, Outlook
 */
export function exportToICS(events) {
  if (!events || !Array.isArray(events) || events.length === 0) {
    return { success: false, error: "내보낼 일정이 없습니다." };
  }

  try {
    const formatIcsDate = (dateStr, timeStr = "09:00") => {
      const cleanDate = dateStr.replace(/-/g, "");
      const cleanTime = (timeStr || "09:00").replace(/:/g, "") + "00";
      return `${cleanDate}T${cleanTime}`;
    };

    let icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Planor//Calendar Sync//KO",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:Planor 일정",
    ];

    events.forEach((ev) => {
      const start = formatIcsDate(ev.date, ev.startTime || ev.time || "09:00");
      const end = formatIcsDate(ev.date, ev.endTime || (ev.time ? addHours(ev.time, 1) : "10:00"));
      const uid = `planor-${ev.id || Date.now()}-${Math.random().toString(36).substr(2, 6)}@planor.app`;
      const title = (ev.title || "새 일정").replace(/,/g, "\\,").replace(/;/g, "\\;");
      const desc = ((ev.category ? `[${ev.category}] ` : "") + (ev.memo || "")).replace(/,/g, "\\,").replace(/;/g, "\\;");

      icsContent.push("BEGIN:VEVENT");
      icsContent.push(`UID:${uid}`);
      icsContent.push(`DTSTAMP:${formatIcsDate(new Date().toISOString().slice(0, 10), "00:00")}Z`);
      icsContent.push(`DTSTART:${start}`);
      icsContent.push(`DTEND:${end}`);
      icsContent.push(`SUMMARY:${title}`);
      if (desc) icsContent.push(`DESCRIPTION:${desc}`);
      icsContent.push("END:VEVENT");
    });

    icsContent.push("END:VCALENDAR");

    const blob = new Blob([icsContent.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `planor-calendar-${new Date().toISOString().slice(0, 10)}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    return { success: true };
  } catch (err) {
    console.error("ICS export failed:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Parses iCalendar (.ics) text from Google Calendar, Naver Calendar, Apple Calendar
 * and converts them into Planor event objects.
 */
export function parseICS(icsText) {
  if (!icsText || typeof icsText !== "string") {
    return { success: false, error: "유효하지 않은 캘린더 파일 내용입니다." };
  }

  try {
    // Unfold lines: lines starting with space or tab are continuation of previous line
    const unfolded = icsText.replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "");
    const lines = unfolded.split(/\r?\n/);

    const parsedEvents = [];
    let inEvent = false;
    let cur = {};

    const parseDateVal = (val) => {
      // Handles values like:
      // "20261114" (all day)
      // "20261114T090000"
      // "20261114T090000Z"
      // "TZID=Asia/Seoul:20261114T090000"
      const clean = val.includes(":") ? val.split(":").pop() : val;
      const digits = clean.replace(/[^0-9]/g, "");
      if (digits.length < 8) return { dateStr: "", timeStr: "" };
      const y = digits.slice(0, 4);
      const m = digits.slice(4, 6);
      const d = digits.slice(6, 8);
      const dateStr = `${y}-${m}-${d}`;
      let timeStr = "";
      if (digits.length >= 12) {
        timeStr = `${digits.slice(8, 10)}:${digits.slice(10, 12)}`;
      }
      return { dateStr, timeStr };
    };

    const unescapeIcs = (str) => {
      if (!str) return "";
      return str
        .replace(/\\n/gi, "\n")
        .replace(/\\,/g, ",")
        .replace(/\\;/g, ";")
        .replace(/\\\\/g, "\\")
        .trim();
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      if (line === "BEGIN:VEVENT") {
        inEvent = true;
        cur = {};
        continue;
      }

      if (line === "END:VEVENT") {
        if (inEvent && cur.date) {
          parsedEvents.push({
            id: cur.uid || `ics-${Date.now()}-${Math.random().toString(36).substr(2, 7)}`,
            title: cur.title || "가져온 일정",
            date: cur.date,
            startTime: cur.startTime || "09:00",
            endTime: cur.endTime || "10:00",
            category: cur.category || "외부 캘린더",
            color: cur.color || "#0071e3",
            memo: cur.memo || "",
          });
        }
        inEvent = false;
        cur = {};
        continue;
      }

      if (!inEvent) continue;

      const colonIdx = line.indexOf(":");
      if (colonIdx === -1) continue;

      const rawKey = line.slice(0, colonIdx);
      const rawVal = line.slice(colonIdx + 1);
      const keyName = rawKey.split(";")[0].toUpperCase();

      if (keyName === "SUMMARY") {
        cur.title = unescapeIcs(rawVal);
      } else if (keyName === "DTSTART") {
        const { dateStr, timeStr } = parseDateVal(line);
        cur.date = dateStr;
        if (timeStr) cur.startTime = timeStr;
      } else if (keyName === "DTEND") {
        const { timeStr } = parseDateVal(line);
        if (timeStr) cur.endTime = timeStr;
      } else if (keyName === "DESCRIPTION") {
        cur.memo = unescapeIcs(rawVal);
      } else if (keyName === "CATEGORIES") {
        cur.category = unescapeIcs(rawVal.split(",")[0]);
      } else if (keyName === "UID") {
        cur.uid = rawVal.trim();
      }
    }

    return { success: true, events: parsedEvents, count: parsedEvents.length };
  } catch (err) {
    return { success: false, error: "캘린더 파싱 오류: " + err.message };
  }
}

function addHours(timeStr, hours) {
  try {
    const [h, m] = timeStr.split(":").map(Number);
    const newH = (h + hours) % 24;
    return `${String(newH).padStart(2, "0")}:${String(m || 0).padStart(2, "0")}`;
  } catch {
    return "10:00";
  }
}

/**
 * Creates an automatic local snapshot for data loss prevention
 * Keeps up to 5 rolling snapshots in browser storage
 */
export function createAutoSnapshot(reason = "자동 저장") {
  try {
    const snapshot = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      reason,
      payload: {},
    };

    STORAGE_KEYS.forEach((key) => {
      const val = localStorage.getItem(key);
      if (val !== null) snapshot.payload[key] = val;
    });

    const rawHistory = localStorage.getItem("planor-local-snapshots");
    let history = rawHistory ? JSON.parse(rawHistory) : [];
    history = [snapshot, ...history].slice(0, 5);
    localStorage.setItem("planor-local-snapshots", JSON.stringify(history));
    return { success: true };
  } catch (err) {
    console.warn("Failed to create auto snapshot:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Checks backup health: returns last backup date and whether backup is recommended
 */
export function checkBackupHealth() {
  try {
    const lastBackup = localStorage.getItem("planor-last-backup-date");
    if (!lastBackup) {
      return { hasBackup: false, daysAgo: null, needsBackup: true };
    }
    const daysAgo = Math.floor((Date.now() - new Date(lastBackup).getTime()) / (1000 * 60 * 60 * 24));
    return {
      hasBackup: true,
      lastDate: new Date(lastBackup).toLocaleDateString("ko-KR"),
      daysAgo,
      needsBackup: daysAgo >= 7,
    };
  } catch {
    return { hasBackup: false, daysAgo: null, needsBackup: true };
  }
}

// ─── Auto Daily Backup ────────────────────────────────────────────────────────
const AUTO_BACKUP_STORAGE_KEY = "planor-auto-daily-backup-v1";
const AUTO_BACKUP_DATE_KEY = "planor-auto-daily-backup-date";

/**
 * Runs silently in background on app start.
 * Saves a complete snapshot once every day into localStorage without bothering the user.
 */
export function runAutoDailyBackup() {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const lastDate = localStorage.getItem(AUTO_BACKUP_DATE_KEY);

    if (lastDate === today) {
      return { success: true, skipped: true };
    }

    const payload = {};
    STORAGE_KEYS.forEach((key) => {
      const val = localStorage.getItem(key);
      if (val !== null) {
        try {
          payload[key] = JSON.parse(val);
        } catch {
          payload[key] = val;
        }
      }
    });

    const backupData = {
      version: 2,
      exportDate: new Date().toISOString(),
      appName: "Planor",
      type: "auto-daily",
      payload,
    };

    localStorage.setItem(AUTO_BACKUP_STORAGE_KEY, JSON.stringify(backupData));
    localStorage.setItem(AUTO_BACKUP_DATE_KEY, today);
    return { success: true, date: today };
  } catch (err) {
    console.warn("자동 일일 백업 오류:", err);
    return { success: false, error: err.message };
  }
}

export function getAutoDailyBackupInfo() {
  try {
    const date = localStorage.getItem(AUTO_BACKUP_DATE_KEY);
    const raw = localStorage.getItem(AUTO_BACKUP_STORAGE_KEY);
    if (!date || !raw) return { exists: false };
    return {
      exists: true,
      date,
      sizeKb: Math.max(1, Math.round(raw.length / 1024)),
    };
  } catch {
    return { exists: false };
  }
}

export function restoreAutoDailyBackup() {
  try {
    const raw = localStorage.getItem(AUTO_BACKUP_STORAGE_KEY);
    if (!raw) return { success: false, error: "자동 백업 데이터가 없습니다." };
    const data = JSON.parse(raw);
    const payload = data.payload || {};
    let restoredCount = 0;
    Object.keys(payload).forEach((key) => {
      const val = payload[key];
      const toStore = typeof val === "string" ? val : JSON.stringify(val);
      localStorage.setItem(key, toStore);
      restoredCount++;
    });
    return { success: true, count: restoredCount, date: data.exportDate };
  } catch (err) {
    return { success: false, error: err.message };
  }
}
