import { useState, useEffect, useRef } from "react";
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  Plus,
  Trash2,
  Check,
  Flame,
  CheckSquare,
  ArrowUp,
  ArrowDown,
  CalendarPlus,
} from "lucide-react";
import { commitSnapshot } from "../../utils/timeMachine";

const DAYS_FULL_KR = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
const padZ = (n) => String(n).padStart(2, "0");
const fmtHM = (sec) => {
  const m = Math.floor(sec / 60);
  const h = Math.floor(m / 60);
  const remM = m % 60;
  if (h > 0) return `${h}시간 ${remM}분`;
  return `${remM}분`;
};

export function HomeTab({ showToast }) {
  const [now, setNow] = useState(new Date());
  const inputRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Checklist stored in localStorage
  const [checklist, setChecklist] = useState(() => {
    try {
      const saved = localStorage.getItem("planor-daily-checklist-v1");
      return saved
        ? JSON.parse(saved)
        : [
            { id: 1, text: "오늘의 주요 목표 3가지 정리하기", done: false },
            { id: 2, text: "집중 순공 타이머 2시간 달성하기", done: false },
            { id: 3, text: "학습 내용 핵심 노트 정리 및 복습", done: false },
          ];
    } catch {
      return [];
    }
  });

  const [newTodo, setNewTodo] = useState("");

  // Study sessions from localStorage
  const [studySessions] = useState(() => {
    try {
      const saved = localStorage.getItem("planor-v2-study");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Save checklist to localStorage & real-time snapshot
  useEffect(() => {
    try {
      localStorage.setItem("planor-daily-checklist-v1", JSON.stringify(checklist));
      commitSnapshot("체크리스트 변경");
    } catch (err) {
      console.warn("Checklist save error:", err);
    }
  }, [checklist]);

  // Global keyboard shortcut: Cmd/Ctrl + K to focus todo input
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const addTodo = (e) => {
    e.preventDefault();
    if (!newTodo.trim()) return;
    setChecklist([
      ...checklist,
      {
        id: Date.now(),
        text: newTodo.trim(),
        done: false,
      },
    ]);
    setNewTodo("");
    showToast?.("새로운 할 일이 추가되었습니다.");
  };

  const toggleCheck = (id) => {
    setChecklist(
      checklist.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      )
    );
  };

  const deleteTodo = (id) => {
    setChecklist(checklist.filter((item) => item.id !== id));
  };

  // Move todo up / down
  const moveTodo = (index, direction) => {
    const newIdx = index + direction;
    if (newIdx < 0 || newIdx >= checklist.length) return;
    const updated = [...checklist];
    const [moved] = updated.splice(index, 1);
    updated.splice(newIdx, 0, moved);
    setChecklist(updated);
  };

  // Postpone to tomorrow (adds to calendar events for tomorrow)
  const postponeToTomorrow = (item) => {
    try {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowKey = tomorrow.toLocaleDateString("sv");

      // Add to calendar events
      const rawEvents = localStorage.getItem("planor-v2-events");
      const currentEvents = rawEvents ? JSON.parse(rawEvents) : [];
      const newEvent = {
        id: Date.now(),
        title: item.text,
        date: tomorrowKey,
        time: "10:00",
        category: "내일로 미룸",
        color: "#ff9500",
      };
      localStorage.setItem("planor-v2-events", JSON.stringify([...currentEvents, newEvent]));

      // Mark done or remove from today
      setChecklist(checklist.filter((i) => i.id !== item.id));
      showToast?.(`🗓️ '${item.text}' 일정이 내일 달력으로 이동되었습니다.`);
    } catch {
      showToast?.("이동 중 오류가 발생했습니다.");
    }
  };

  // Compute today's study stats
  const todayKey = now.toLocaleDateString("sv");
  const todaySessions = studySessions.filter((s) => s.date === todayKey);
  const totalStudyTime = todaySessions.reduce((acc, s) => acc + (s.studyTime || 0), 0);

  const doneCount = checklist.filter((item) => item.done).length;
  const totalCount = checklist.length;
  const progressPct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;

  const h = padZ(now.getHours());
  const m = padZ(now.getMinutes());
  const s = padZ(now.getSeconds());
  const dateFormatted = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 ${DAYS_FULL_KR[now.getDay()]}`;

  return (
    <div className="tab-content-enter">
      {/* Big Clock Widget */}
      <div className="glass-card big-clock-container">
        <div className="big-clock-digits">
          <span>{h}</span>
          <span className="big-clock-colon">:</span>
          <span>{m}</span>
          <span className="big-clock-sec">:{s}</span>
        </div>
        <div className="big-clock-date">
          <CalendarIcon size={16} opacity={0.7} />
          <span>{dateFormatted}</span>
        </div>
      </div>

      {/* Daily Quick Summary Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 14,
          margin: "20px 0",
        }}
      >
        <div className="glass-card" style={{ padding: "18px 20px" }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: "var(--text-muted)",
              marginBottom: 6,
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Flame size={14} color="var(--apple-orange)" />
            오늘의 집중 순공
          </div>
          <div
            style={{
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: "-0.5px",
              color: "var(--text-primary)",
            }}
          >
            {fmtHM(totalStudyTime)}
          </div>
          <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 4 }}>
            {todaySessions.length}개의 집중 세션 완료
          </div>
        </div>

        <div className="glass-card" style={{ padding: "18px 20px" }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: "var(--text-muted)",
              marginBottom: 6,
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <CheckSquare size={14} color="var(--apple-green)" />
            할 일 달성률
          </div>
          <div
            style={{
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: "-0.5px",
              color: "var(--text-primary)",
            }}
          >
            {doneCount} / {totalCount}{" "}
            <span style={{ fontSize: 15, fontWeight: 600, color: "var(--text-muted)" }}>
              ({progressPct}%)
            </span>
          </div>
          <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 4 }}>
            {progressPct === 100 && totalCount > 0
              ? "🎉 오늘 목표를 모두 완료했어요!"
              : "오늘 할 일들을 차근차근 해결해보세요"}
          </div>
        </div>
      </div>

      {/* Notion & Apple style Daily Checklist */}
      <div className="glass-card checklist-container">
        <div className="section-header" style={{ marginBottom: 10 }}>
          <div>
            <div className="section-title">
              <CheckCircle2 size={18} color="var(--text-primary)" />
              오늘의 할 일 체크리스트
            </div>
            <div className="section-subtitle">
              단축키 <kbd style={{ padding: "1px 5px", borderRadius: 4, background: "rgba(128,128,128,0.2)", fontSize: 11 }}>Cmd/Ctrl+K</kbd>로 빠르게 추가하세요
            </div>
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)" }}>
            {doneCount}/{totalCount} 완료
          </span>
        </div>

        {/* Progress Bar */}
        <div className="checklist-progress-bar">
          <div
            className="checklist-progress-fill"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Add Todo Input */}
        <form onSubmit={addTodo} className="checklist-add-form">
          <div className="input-wrap" style={{ flex: 1 }}>
            <Plus size={16} color="var(--text-muted)" />
            <input
              ref={inputRef}
              type="text"
              placeholder="새로운 할 일 작성 (Enter를 눌러 추가, Cmd/Ctrl+K)..."
              value={newTodo}
              onChange={(e) => setNewTodo(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-pill btn-primary btn-sm">
            추가
          </button>
        </form>

        {/* Todo List Items with Reordering & Postpone Actions */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 4 }}>
          {checklist.length === 0 ? (
            <div
              style={{
                padding: "30px 20px",
                textAlign: "center",
                color: "var(--text-muted)",
                fontSize: 13.5,
              }}
            >
              등록된 할 일이 없습니다. 위의 입력창에서 새로운 할 일을 등록해보세요!
            </div>
          ) : (
            checklist.map((item, idx) => (
              <div key={item.id} className="checklist-item">
                <div
                  className="checklist-item-left"
                  onClick={() => toggleCheck(item.id)}
                >
                  <div className={`custom-checkbox ${item.done ? "checked" : ""}`}>
                    {item.done && <Check size={13} strokeWidth={3} />}
                  </div>
                  <span className={`checklist-text ${item.done ? "checked" : ""}`}>
                    {item.text}
                  </span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  {/* Reorder Buttons */}
                  <button
                    type="button"
                    className="checklist-action-btn"
                    onClick={() => moveTodo(idx, -1)}
                    disabled={idx === 0}
                    title="위로 이동"
                    style={{ opacity: idx === 0 ? 0.3 : 0.8 }}
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    className="checklist-action-btn"
                    onClick={() => moveTodo(idx, 1)}
                    disabled={idx === checklist.length - 1}
                    title="아래로 이동"
                    style={{ opacity: idx === checklist.length - 1 ? 0.3 : 0.8 }}
                  >
                    <ArrowDown size={13} />
                  </button>

                  {/* Postpone to Tomorrow */}
                  {!item.done && (
                    <button
                      type="button"
                      className="checklist-action-btn"
                      onClick={() => postponeToTomorrow(item)}
                      title="내일로 미루기 (달력 등록)"
                    >
                      <CalendarPlus size={13} />
                    </button>
                  )}

                  {/* Delete Button */}
                  <button
                    type="button"
                    className="checklist-delete-btn"
                    onClick={() => deleteTodo(item.id)}
                    title="삭제"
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

