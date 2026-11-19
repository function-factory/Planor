/**
 * Planor Time Machine & Real-Time Snapshot Engine
 * - Google Drive-style real-time persistence with live status indicator
 * - Apple Time Machine-style persistent multi-version history surviving window close
 * - Lightweight diff/checksum to avoid redundant snapshots
 * - Instant Undo / Redo support
 */

import { STORAGE_KEYS } from "./backup";

const TIMEMACHINE_STORAGE_KEY = "planor-timemachine-history-v1";
const TIMEMACHINE_POINTER_KEY = "planor-timemachine-pointer-v1";
const MAX_SNAPSHOTS = 12; // 일정량(최대 12개) 쌓이면 오래된 스냅샷 자동 정리
const SNAPSHOT_THROTTLE_MS = 60 * 1000; // 1분 스냅샷 간격 (불필요한 과도 생성 방지)

let lastSnapshotTime = 0;
let pendingSnapshotTimer = null;

/**
 * Fast DJB2 hash for payload fingerprinting
 */
function fastHash(str) {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i);
  }
  return (hash >>> 0).toString(16);
}

/**
 * Capture current application state from localStorage
 */
export function captureCurrentState() {
  const payload = {};
  STORAGE_KEYS.forEach((key) => {
    const val = localStorage.getItem(key);
    if (val !== null) payload[key] = val;
  });
  return payload;
}

/**
 * Generates an automatic human-readable summary of state
 */
function generateSummary(payload) {
  try {
    const checklistRaw = payload["planor-daily-checklist-v1"];
    const eventsRaw = payload["planor-v2-events"];
    const notesRaw = payload["planor-user-notes"];

    const checklist = checklistRaw ? JSON.parse(checklistRaw) : [];
    const events = eventsRaw ? JSON.parse(eventsRaw) : [];
    const notes = notesRaw ? JSON.parse(notesRaw) : [];

    const doneCount = checklist.filter((c) => c.done).length;
    return `할 일 ${doneCount}/${checklist.length} · 일정 ${events.length}개 · 메모 ${notes.length}개`;
  } catch {
    return "데이터 체크포인트";
  }
}

/**
 * Internal commit helper
 */
function performCommit(actionLabel) {
  try {
    const currentPayload = captureCurrentState();
    const serialized = JSON.stringify(currentPayload);
    const hash = fastHash(serialized);

    const history = getSnapshotHistory();
    const latest = history[0];

    // Deduplication: do not save if state is identical to the latest
    if (latest && latest.hash === hash) {
      notifySaveStatus("saved", "모든 변경사항이 로컬에 저장됨");
      return { success: true, skipped: true };
    }

    notifySaveStatus("saving", "변경사항 저장 중...");

    const snapshot = {
      id: `snap_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      timestamp: new Date().toISOString(),
      label: actionLabel,
      summary: generateSummary(currentPayload),
      hash,
      data: currentPayload,
    };

    // Keep chronological list (newest first), limit to MAX_SNAPSHOTS (자동 정리)
    const updated = [snapshot, ...history].slice(0, MAX_SNAPSHOTS);
    localStorage.setItem(TIMEMACHINE_STORAGE_KEY, JSON.stringify(updated));
    localStorage.setItem(TIMEMACHINE_POINTER_KEY, "0");
    lastSnapshotTime = Date.now();

    setTimeout(() => {
      notifySaveStatus("saved", "모든 변경사항이 로컬에 안전하게 저장됨");
    }, 200);

    return { success: true, snapshot };
  } catch (err) {
    console.warn("Time Machine commit error:", err);
    notifySaveStatus("error", "로컬 저장소 동기화 실패");
    return { success: false, error: err.message };
  }
}

/**
 * Commit a new snapshot to persistent Time Machine history.
 * Throttled to ~1 minute intervals so snapshots don't clutter on every single micro-action.
 * Explicit actions (like initial load or force) can pass force = true.
 */
export function commitSnapshot(actionLabel = "자동 저장", force = false) {
  const now = Date.now();

  if (force || now - lastSnapshotTime >= SNAPSHOT_THROTTLE_MS) {
    if (pendingSnapshotTimer) {
      clearTimeout(pendingSnapshotTimer);
      pendingSnapshotTimer = null;
    }
    return performCommit(actionLabel);
  }

  // Schedule delayed commit so the final state within the 1-minute window is preserved
  if (!pendingSnapshotTimer) {
    const delay = Math.max(1000, SNAPSHOT_THROTTLE_MS - (now - lastSnapshotTime));
    pendingSnapshotTimer = setTimeout(() => {
      pendingSnapshotTimer = null;
      performCommit(actionLabel);
    }, delay);
  }

  notifySaveStatus("saved", "모든 변경사항이 로컬에 저장됨");
  return { success: true, scheduled: true };
}

/**
 * Retrieve persistent snapshot history (survives browser close)
 */
export function getSnapshotHistory() {
  try {
    const raw = localStorage.getItem(TIMEMACHINE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Restore state from a specific snapshot ID
 */
export function restoreSnapshotById(snapshotId) {
  try {
    const history = getSnapshotHistory();
    const targetIdx = history.findIndex((s) => s.id === snapshotId);
    if (targetIdx === -1) throw new Error("스냅샷을 찾을 수 없습니다.");

    const target = history[targetIdx];
    if (!target.data) throw new Error("스냅샷 데이터가 손상되었습니다.");

    // Apply data to localStorage
    Object.keys(target.data).forEach((key) => {
      localStorage.setItem(key, target.data[key]);
    });

    localStorage.setItem(TIMEMACHINE_POINTER_KEY, String(targetIdx));
    notifySaveStatus("saved", `${target.label} 시점으로 복원됨`);

    return { success: true, snapshot: target };
  } catch (err) {
    console.error("Time Machine restore failed:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Undo to previous snapshot in history
 */
export function undoTimeMachine() {
  try {
    const history = getSnapshotHistory();
    if (history.length <= 1) return { success: false, error: "되돌릴 이전 기록이 없습니다." };

    let pointer = Number(localStorage.getItem(TIMEMACHINE_POINTER_KEY) || 0);
    const nextPointer = pointer + 1;
    if (nextPointer >= history.length) {
      return { success: false, error: "가장 오래된 스냅샷입니다." };
    }

    const target = history[nextPointer];
    Object.keys(target.data).forEach((key) => {
      localStorage.setItem(key, target.data[key]);
    });

    localStorage.setItem(TIMEMACHINE_POINTER_KEY, String(nextPointer));
    return { success: true, snapshot: target };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

/**
 * Redo to next snapshot in history
 */
export function redoTimeMachine() {
  try {
    const history = getSnapshotHistory();
    let pointer = Number(localStorage.getItem(TIMEMACHINE_POINTER_KEY) || 0);
    if (pointer <= 0) return { success: false, error: "다시 실행할 최신 기록이 없습니다." };

    const nextPointer = pointer - 1;
    const target = history[nextPointer];
    Object.keys(target.data).forEach((key) => {
      localStorage.setItem(key, target.data[key]);
    });

    localStorage.setItem(TIMEMACHINE_POINTER_KEY, String(nextPointer));
    return { success: true, snapshot: target };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

/**
 * Broadcast real-time save status events across UI
 */
export function notifySaveStatus(status, message) {
  try {
    const event = new CustomEvent("planor-save-status", {
      detail: { status, message, time: new Date().toISOString() },
    });
    window.dispatchEvent(event);
  } catch (err) {
    console.warn("notifySaveStatus error:", err);
  }
}

