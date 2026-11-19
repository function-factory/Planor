import { useState, useEffect } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Coffee,
  Save,
  BookOpen,
  Trash2,
} from "lucide-react";
import { commitSnapshot } from "../../utils/timeMachine";

const SUBJECTS_DEFAULT = ["수학", "영어", "국어", "코딩", "과학", "독서"];

const padZ = (n) => String(n).padStart(2, "0");
const fmtSec = (sec) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${padZ(m)}:${padZ(s)}`;
};
const fmtHM = (sec) => {
  const m = Math.floor(sec / 60);
  const h = Math.floor(m / 60);
  const remM = m % 60;
  if (h > 0) return `${h}시간 ${remM}분`;
  return `${remM}분`;
};

export function StudyTab({ onSessionSaved, showToast }) {
  // Study sessions from localStorage
  const [sessions, setSessions] = useState(() => {
    try {
      const saved = localStorage.getItem("planor-v2-study");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const saveSessionsToLS = (updated, label = "순공 세션 기록") => {
    setSessions(updated);
    try {
      localStorage.setItem("planor-v2-study", JSON.stringify(updated));
      commitSnapshot(label);
    } catch (err) {
      console.warn("Study sessions save error:", err);
    }
    onSessionSaved?.(updated);
  };

  const [timerMode, setTimerMode] = useState(() => {
    try {
      return localStorage.getItem("planor-v2-timer-mode") || "stopwatch";
    } catch {
      return "stopwatch";
    }
  });

  const [subjects] = useState(() => {
    try {
      const saved = localStorage.getItem("planor-v2-subjects");
      return saved ? JSON.parse(saved) : SUBJECTS_DEFAULT;
    } catch {
      return SUBJECTS_DEFAULT;
    }
  });

  const [selectedSubject, setSelectedSubject] = useState(() => {
    try {
      return localStorage.getItem("planor-v2-study-sel-subject") || "수학";
    } catch {
      return "수학";
    }
  });

  // Timer run states
  const [phase, setPhase] = useState("idle"); // idle | study | rest | done
  const [studyElapsed, setStudyElapsed] = useState(0);
  const [restElapsed, setRestElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [timerStart, setTimerStart] = useState(null);
  const [sessionStart, setSessionStart] = useState(null);
  const [customMin, setCustomMin] = useState(30);
  const [memo, setMemo] = useState("");
  const [, setTick] = useState(0);

  const POMO_STUDY = 25 * 60;
  const POMO_REST = 5 * 60;
  const targetDuration =
    timerMode === "pomodoro"
      ? POMO_STUDY
      : timerMode === "custom"
      ? customMin * 60
      : null;

  // Exact timestamp-based calculation (immune to browser background tab throttling)
  const activeStudy =
    phase === "study" && running && timerStart
      ? studyElapsed + Math.floor((Date.now() - timerStart) / 1000)
      : studyElapsed;

  const activeRest =
    phase === "rest" && running && timerStart
      ? restElapsed + Math.floor((Date.now() - timerStart) / 1000)
      : restElapsed;

  // High-precision ticker + tab visibility change listener
  useEffect(() => {
    let t = null;
    if (running && phase !== "idle" && phase !== "done") {
      t = setInterval(() => setTick((tk) => tk + 1), 1000);
    }

    const handleVisibility = () => {
      // Force instantaneous re-render with accurate Date.now() when returning to tab
      if (document.visibilityState === "visible") {
        setTick((tk) => tk + 1);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      if (t) clearInterval(t);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [running, phase]);

  // Pomodoro automatic phase transition
  useEffect(() => {
    if (!running) return;
    if (phase === "study" && targetDuration && activeStudy >= targetDuration) {
      setStudyElapsed(targetDuration);
      if (timerMode === "pomodoro") {
        setPhase("rest");
        setTimerStart(Date.now());
        setRestElapsed(0);
        showToast?.("⏰ 뽀모도로 집중 완료! 5분 휴식을 시작합니다.");
      } else {
        setRunning(false);
        setTimerStart(null);
        setPhase("done");
        showToast?.("🎉 목표 시간 달성! 세션을 저장해보세요.");
      }
    } else if (phase === "rest" && timerMode === "pomodoro" && activeRest >= POMO_REST) {
      setRestElapsed(POMO_REST);
      setRunning(false);
      setTimerStart(null);
      setPhase("done");
      showToast?.("☕ 휴식 종료! 다음 세션을 준비하세요.");
    }
  }, [activeStudy, activeRest, running, phase, targetDuration, timerMode]);

  const startTimer = () => {
    setPhase("study");
    setRunning(true);
    setTimerStart(Date.now());
    if (!sessionStart) setSessionStart(Date.now());
  };

  const togglePause = () => {
    if (running) {
      const activeSeg = Math.floor((Date.now() - timerStart) / 1000);
      if (phase === "study") setStudyElapsed((e) => e + activeSeg);
      else if (phase === "rest") setRestElapsed((e) => e + activeSeg);
      setRunning(false);
      setTimerStart(null);
    } else {
      setRunning(true);
      setTimerStart(Date.now());
    }
  };

  const switchToRest = () => {
    if (phase === "study" && running && timerStart) {
      const activeSeg = Math.floor((Date.now() - timerStart) / 1000);
      setStudyElapsed((e) => e + activeSeg);
    }
    setPhase("rest");
    setRunning(true);
    setTimerStart(Date.now());
  };

  const saveSession = () => {
    if (activeStudy === 0) {
      showToast?.("공부 시간이 없습니다.");
      return;
    }
    const newSession = {
      id: Date.now(),
      date: new Date().toLocaleDateString("sv"),
      subject: selectedSubject,
      studyTime: activeStudy,
      restTime: activeRest,
      memo: memo.trim(),
    };
    const updated = [newSession, ...sessions];
    saveSessionsToLS(updated);

    // Reset timer state
    setPhase("idle");
    setRunning(false);
    setStudyElapsed(0);
    setRestElapsed(0);
    setTimerStart(null);
    setSessionStart(null);
    setMemo("");
    showToast?.(`✅ ${fmtHM(newSession.studyTime)} 세션이 저장되었습니다.`);
  };

  const resetTimer = () => {
    setPhase("idle");
    setRunning(false);
    setStudyElapsed(0);
    setRestElapsed(0);
    setTimerStart(null);
    setSessionStart(null);
  };

  const deleteSession = (id) => {
    const updated = sessions.filter((s) => s.id !== id);
    saveSessionsToLS(updated);
    showToast?.("세션 기록이 삭제되었습니다.");
  };

  // Ring dimension & progress computation
  let progressPct = 0;
  if (phase === "study" && targetDuration) {
    progressPct = Math.min(activeStudy / targetDuration, 1);
  } else if (phase === "rest" && timerMode === "pomodoro") {
    progressPct = Math.min(activeRest / POMO_REST, 1);
  } else if (timerMode === "stopwatch") {
    progressPct = ((activeStudy % 3600) / 3600);
  }

  const radius = 95;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - progressPct * circumference;
  const currentDisplayTime = phase === "rest" ? fmtSec(activeRest) : fmtSec(activeStudy);

  // Today totals
  const todayKey = new Date().toLocaleDateString("sv");
  const todaySessions = sessions.filter((s) => s.date === todayKey);
  const todayStudySum = todaySessions.reduce((acc, s) => acc + (s.studyTime || 0), 0);
  const todayRestSum = todaySessions.reduce((acc, s) => acc + (s.restTime || 0), 0);

  return (
    <div className="tab-content-enter" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Mode Selector & Subject Pills */}
      <div className="glass-card" style={{ padding: "18px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <div className="segmented-control" style={{ width: "100%", flex: 1 }}>
            {[
              { id: "stopwatch", label: "스톱워치" },
              { id: "pomodoro", label: "뽀모도로 (25분)" },
              { id: "custom", label: "커스텀" },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                className={`segmented-btn ${timerMode === m.id ? "active" : ""}`}
                style={{
                  flex: 1,
                  textAlign: "center",
                  justifyContent: "center",
                  padding: "10px 14px",
                  fontSize: 13.5,
                  fontWeight: timerMode === m.id ? 700 : 600,
                }}
                onClick={() => {
                  setTimerMode(m.id);
                  try {
                    localStorage.setItem("planor-v2-timer-mode", m.id);
                  } catch (err) {
                    console.warn("Timer mode save error:", err);
                  }
                  resetTimer();
                }}
              >
                {m.label}
              </button>
            ))}
          </div>

          {timerMode === "custom" && phase === "idle" && (
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)" }}>목표:</span>
              <input
                type="number"
                min="1"
                max="300"
                value={customMin}
                onChange={(e) => setCustomMin(Number(e.target.value))}
                style={{
                  width: 58,
                  padding: "6px 8px",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--input-bg)",
                  border: "1px solid var(--input-border)",
                  textAlign: "center",
                  fontWeight: 700,
                  fontSize: 13,
                  color: "var(--text-primary)",
                }}
              />
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>분</span>
            </div>
          )}
        </div>

        {/* Subjects Bar */}
        <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
          {subjects.map((sub) => (
            <button
              key={sub}
              onClick={() => {
                setSelectedSubject(sub);
                try {
                  localStorage.setItem("planor-v2-study-sel-subject", sub);
                } catch (err) {
                  console.warn("Subject save error:", err);
                }
              }}
              style={{
                padding: "6px 14px",
                borderRadius: 9999,
                fontSize: 12,
                fontWeight: 700,
                border: "1px solid var(--card-border)",
                background: selectedSubject === sub ? "var(--accent)" : "var(--card-bg)",
                color: selectedSubject === sub ? "var(--accent-contrast)" : "var(--text-secondary)",
                cursor: "pointer",
                transition: "all 0.2s",
                whiteSpace: "nowrap",
              }}
            >
              {sub}
            </button>
          ))}
        </div>
      </div>

      {/* Main Apple Circular Timer Widget */}
      <div className="glass-card timer-container">
        <div className="timer-ring-wrapper">
          <svg className="timer-svg" width="240" height="240">
            <circle
              className="timer-circle-bg"
              cx="120"
              cy="120"
              r={radius}
            />
            <circle
              className="timer-circle-progress"
              cx="120"
              cy="120"
              r={radius}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>

          <div className="timer-inner-content">
            <span className="timer-phase-badge">
              {phase === "rest" ? "☕ 휴식 중" : phase === "study" ? `🔥 ${selectedSubject} 집중` : "준비됨"}
            </span>
            <div className="timer-digits">{currentDisplayTime}</div>
            <div className="timer-sub-time">
              {phase === "rest"
                ? `공부 누적: ${fmtHM(activeStudy)}`
                : targetDuration
                ? `목표: ${fmtHM(targetDuration)}`
                : "시간 측정 중"}
            </div>
          </div>
        </div>

        {/* Controls Row */}
        <div className="timer-controls-row">
          {phase === "idle" ? (
            <button className="btn-pill btn-primary" onClick={startTimer} style={{ padding: "12px 32px", fontSize: 15 }}>
              <Play size={18} />
              집중 시작
            </button>
          ) : (
            <>
              <button
                className="btn-pill btn-secondary"
                onClick={togglePause}
                style={{ padding: "10px 22px" }}
              >
                {running ? <Pause size={17} /> : <Play size={17} />}
                {running ? "일시 정지" : "계속"}
              </button>

              {phase === "study" && (
                <button
                  className="btn-pill btn-secondary"
                  onClick={switchToRest}
                  style={{ padding: "10px 18px" }}
                  title="휴식으로 전환"
                >
                  <Coffee size={16} />
                  휴식
                </button>
              )}

              <button
                className="btn-pill btn-primary"
                onClick={saveSession}
                style={{ padding: "10px 22px" }}
              >
                <Save size={16} />
                세션 저장
              </button>

              <button
                className="btn-pill btn-ghost btn-sm"
                onClick={resetTimer}
                title="초기화"
              >
                <RotateCcw size={16} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Today Stats Summary */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <div className="glass-card" style={{ padding: "16px 20px" }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", marginBottom: 4 }}>
            오늘 총 순공 시간
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "var(--text-primary)" }}>
            {fmtHM(todayStudySum)}
          </div>
        </div>

        <div className="glass-card" style={{ padding: "16px 20px" }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", marginBottom: 4 }}>
            오늘 총 휴식 시간
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "var(--text-primary)" }}>
            {fmtHM(todayRestSum)}
          </div>
        </div>
      </div>

      {/* Session History */}
      <div className="glass-card">
        <div className="section-header">
          <div className="section-title">
            <BookOpen size={18} />
            집중 세션 기록
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)" }}>
            총 {sessions.length}개 완료
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {sessions.length === 0 ? (
            <div style={{ padding: "30px 20px", textAlign: "center", color: "var(--text-muted)", fontSize: 13.5 }}>
              아직 저장된 집중 세션이 없습니다. 집중을 마친 후 세션을 저장해보세요!
            </div>
          ) : (
            sessions.slice(0, 10).map((sess) => (
              <div key={sess.id} className="session-history-item">
                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text-primary)" }}>
                      {sess.subject || "과목 미지정"}
                    </span>
                    <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{sess.date}</span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    공부 {fmtHM(sess.studyTime)} · 휴식 {fmtHM(sess.restTime || 0)}
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span style={{ fontSize: 14, fontWeight: 800, color: "var(--accent)" }}>
                    +{fmtHM(sess.studyTime)}
                  </span>
                  <button
                    onClick={() => deleteSession(sess.id)}
                    style={{ background: "transparent", color: "var(--text-muted)", padding: 4, cursor: "pointer", border: "none" }}
                    title="세션 삭제"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

