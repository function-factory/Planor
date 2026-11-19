import { useState, useMemo, useRef } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  X,
  Download,
  Upload,
} from "lucide-react";
import { exportToICS, parseICS } from "../../utils/backup";
import { commitSnapshot } from "../../utils/timeMachine";

const DAYS_SHORT_KR = ["일", "월", "화", "수", "목", "금", "토"];

const EVENT_COLOR_OPTIONS = [
  { name: "Apple Blue", value: "#0071e3" },
  { name: "Emerald", value: "#34c759" },
  { name: "Amber", value: "#ff9500" },
  { name: "Crimson", value: "#ff3b30" },
  { name: "Purple", value: "#af52de" },
  { name: "Indigo", value: "#5856d6" },
  { name: "Pink", value: "#ff2d55" },
  { name: "Teal", value: "#5ac8fa" },
];

export function CalendarTab({ showToast }) {
  const [events, setEvents] = useState(() => {
    try {
      const saved = localStorage.getItem("planor-v2-events");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const saveEvents = (newEvents, label = "캘린더 일정 변경") => {
    setEvents(newEvents);
    try {
      localStorage.setItem("planor-v2-events", JSON.stringify(newEvents));
      commitSnapshot(label);
    } catch (err) {
      console.warn("Calendar events save error:", err);
    }
  };

  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());
  const [selectedDate, setSelectedDate] = useState(() => new Date().getDate());
  const icsFileInputRef = useRef(null);

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editEvent, setEditEvent] = useState(null);

  // Form values
  const [fTitle, setFTitle] = useState("");
  const [fColor, setFColor] = useState(EVENT_COLOR_OPTIONS[0].value);
  const [fCategory, setFCategory] = useState("개인");
  const [fStartTime, setFStartTime] = useState("09:00");
  const [fEndTime, setFEndTime] = useState("10:00");
  const [fMemo, setFMemo] = useState("");

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToToday = () => {
    const d = new Date();
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDate(d.getDate());
  };

  // Calendar Grid builder
  const calendarCells = useMemo(() => {
    const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay();
    const daysInCurrent = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrev = new Date(viewYear, viewMonth, 0).getDate();

    const cells = [];
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      cells.push({
        day: daysInPrev - i,
        isCurrentMonth: false,
        year: viewMonth === 0 ? viewYear - 1 : viewYear,
        month: viewMonth === 0 ? 11 : viewMonth - 1,
      });
    }

    for (let d = 1; d <= daysInCurrent; d++) {
      cells.push({
        day: d,
        isCurrentMonth: true,
        year: viewYear,
        month: viewMonth,
      });
    }

    const remaining = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      cells.push({
        day: d,
        isCurrentMonth: false,
        year: viewMonth === 11 ? viewYear + 1 : viewYear,
        month: viewMonth === 11 ? 0 : viewMonth + 1,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const todayStr = new Date().toLocaleDateString("sv");

  // Selected date key "YYYY-MM-DD"
  const selectedDateStr = useMemo(() => {
    const m = String(viewMonth + 1).padStart(2, "0");
    const d = String(selectedDate).padStart(2, "0");
    return `${viewYear}-${m}-${d}`;
  }, [viewYear, viewMonth, selectedDate]);

  const selectedDayOfWeek = useMemo(() => {
    const dateObj = new Date(viewYear, viewMonth, selectedDate);
    return DAYS_SHORT_KR[dateObj.getDay()];
  }, [viewYear, viewMonth, selectedDate]);

  const selectedEvents = useMemo(() => {
    return events.filter((ev) => ev.date === selectedDateStr);
  }, [events, selectedDateStr]);

  const openAdd = () => {
    setEditEvent(null);
    setFTitle("");
    setFColor(EVENT_COLOR_OPTIONS[0].value);
    setFCategory("학습");
    setFStartTime("09:00");
    setFEndTime("10:00");
    setFMemo("");
    setModalOpen(true);
  };

  const openEdit = (ev) => {
    setEditEvent(ev);
    setFTitle(ev.title || "");
    setFColor(ev.color || EVENT_COLOR_OPTIONS[0].value);
    setFCategory(ev.category || "일반");
    setFStartTime(ev.startTime || "09:00");
    setFEndTime(ev.endTime || "10:00");
    setFMemo(ev.memo || "");
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!fTitle.trim()) return;

    if (editEvent) {
      const updated = events.map((ev) =>
        ev.id === editEvent.id
          ? {
              ...ev,
              title: fTitle.trim(),
              color: fColor,
              category: fCategory,
              startTime: fStartTime,
              endTime: fEndTime,
              memo: fMemo.trim(),
            }
          : ev
      );
      saveEvents(updated);
      showToast?.("일정이 수정되었습니다.");
    } else {
      const newEv = {
        id: Date.now(),
        date: selectedDateStr,
        title: fTitle.trim(),
        color: fColor,
        category: fCategory,
        startTime: fStartTime,
        endTime: fEndTime,
        memo: fMemo.trim(),
      };
      saveEvents([...events, newEv]);
      showToast?.("새 일정이 추가되었습니다.");
    }
    setModalOpen(false);
  };

  const handleDelete = () => {
    if (!editEvent) return;
    saveEvents(events.filter((ev) => ev.id !== editEvent.id));
    setModalOpen(false);
    showToast?.("일정이 삭제되었습니다.");
  };

  // iCalendar (.ics) export handler
  const handleExportICS = () => {
    const res = exportToICS(events);
    if (res.success) {
      showToast?.("📅 애플/구글/네이버 캘린더용 .ics 파일이 다운로드되었습니다.");
    } else {
      showToast?.(res.error || "일정 내보내기 실패");
    }
  };

  // iCalendar (.ics) import handler (Google Calendar, Naver Calendar, Apple Calendar)
  const handleImportICSFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result;
        const res = parseICS(text);
        if (!res.success) {
          showToast?.(res.error || "캘린더 파일을 읽지 못했습니다.");
          return;
        }

        if (res.events.length === 0) {
          showToast?.("가져올 수 있는 일정이 없습니다.");
          return;
        }

        // Deduplicate against existing events by title + date + startTime
        const existingKeySet = new Set(
          events.map((ev) => `${ev.date}_${ev.startTime}_${ev.title}`)
        );

        const newImported = res.events.filter(
          (ev) => !existingKeySet.has(`${ev.date}_${ev.startTime}_${ev.title}`)
        );

        if (newImported.length === 0) {
          showToast?.("이미 등록된 일정이거나 중복된 일정입니다.");
          return;
        }

        const merged = [...events, ...newImported];
        saveEvents(merged, `캘린더 가져오기 (${newImported.length}개)`);
        showToast?.(`🗓️ 네이버/구글 캘린더에서 ${newImported.length}개의 일정을 가져왔습니다.`);
      } catch (err) {
        showToast?.("가져오기 중 오류가 발생했습니다: " + err.message);
      } finally {
        if (icsFileInputRef.current) icsFileInputRef.current.value = "";
      }
    };
    reader.onerror = () => {
      showToast?.("파일 읽기 중 오류가 발생했습니다.");
      if (icsFileInputRef.current) icsFileInputRef.current.value = "";
    };
    reader.readAsText(file);
  };

  return (
    <div className="tab-content-enter" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Calendar Header Card */}
      <div className="glass-card cal-header-card">
        <div className="cal-header-bar">
          <div className="cal-header-title">
            <div className="cal-icon-badge">
              <CalendarIcon size={18} />
            </div>
            <span className="cal-title-text">
              {viewYear}년 {viewMonth + 1}월
            </span>
          </div>

          <div className="cal-header-actions">
            <button
              className="btn-pill btn-secondary btn-sm"
              onClick={() => icsFileInputRef.current?.click()}
              title="네이버 / 구글 / 애플 캘린더 .ics 파일 가져오기"
            >
              <Upload size={13} />
              <span>캘린더 가져오기</span>
            </button>
            <input
              ref={icsFileInputRef}
              type="file"
              accept=".ics,.ical,text/calendar"
              style={{ display: "none" }}
              onChange={handleImportICSFile}
            />

            <button
              className="btn-pill btn-secondary btn-sm"
              onClick={handleExportICS}
              title="Apple Calendar / Google Calendar로 일정 내보내기 (.ics)"
            >
              <Download size={13} />
              <span>캘린더 내보내기</span>
            </button>

            <button className="btn-pill btn-secondary btn-sm" onClick={jumpToToday}>
              오늘
            </button>
            <div className="segmented-control" style={{ padding: 2 }}>
              <button className="segmented-btn" onClick={prevMonth} title="이전 달">
                <ChevronLeft size={16} />
              </button>
              <button className="segmented-btn" onClick={nextMonth} title="다음 달">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Days of Week Header */}
        <div className="cal-days-header">
          {DAYS_SHORT_KR.map((d, i) => (
            <div
              key={d}
              className="cal-day-name"
              style={{ color: i === 0 ? "var(--apple-red)" : i === 6 ? "var(--apple-blue)" : "inherit" }}
            >
              {d}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="cal-grid">
          {calendarCells.map((cell, idx) => {
            const isCur = cell.isCurrentMonth;
            const k = `${cell.year}-${String(cell.month + 1).padStart(2, "0")}-${String(cell.day).padStart(2, "0")}`;
            const isToday = k === todayStr;
            const isSelected = isCur && cell.day === selectedDate;
            const dayEvents = events.filter((ev) => ev.date === k);

            return (
              <div
                key={idx}
                className={`cal-cell ${!isCur ? "other-month" : ""} ${isToday ? "today" : ""} ${isSelected ? "selected" : ""}`}
                onClick={() => {
                  if (isCur) {
                    setSelectedDate(cell.day);
                  } else {
                    setViewYear(cell.year);
                    setViewMonth(cell.month);
                    setSelectedDate(cell.day);
                  }
                }}
              >
                <div className="cal-cell-num">{cell.day}</div>
                <div className="cal-cell-events">
                  {dayEvents.slice(0, 3).map((ev) => (
                    <div
                      key={ev.id}
                      className="cal-event-pill"
                      style={{ background: ev.color || "var(--accent)" }}
                      title={`${ev.title} (${ev.startTime || ""})`}
                    >
                      {ev.title}
                    </div>
                  ))}
                  {dayEvents.length > 3 && (
                    <div className="cal-more-tag">+{dayEvents.length - 3}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Date Schedule List */}
      <div className="glass-card" style={{ padding: "20px 22px" }}>
        <div className="section-header" style={{ marginBottom: 18 }}>
          <div>
            <div className="section-title">
              <CalendarIcon size={18} />
              {viewMonth + 1}월 {selectedDate}일 ({selectedDayOfWeek}) 일정
            </div>
            <div className="section-subtitle">
              해당 날짜에 등록된 계획 및 일정 목록입니다
            </div>
          </div>
          <button className="btn-pill btn-primary btn-sm" onClick={openAdd}>
            <Plus size={15} />
            일정 추가
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {selectedEvents.length === 0 ? (
            <div style={{ padding: "36px 20px", textAlign: "center", color: "var(--text-muted)", fontSize: 13.5 }}>
              등록된 일정이 없습니다. 우측 상단의 '+ 일정 추가' 버튼을 눌러 새 일정을 계획해보세요.
            </div>
          ) : (
            selectedEvents
              .sort((a, b) => (a.startTime || "").localeCompare(b.startTime || ""))
              .map((ev) => (
                <div
                  key={ev.id}
                  className="event-item-card"
                  onClick={() => openEdit(ev)}
                  style={{ cursor: "pointer" }}
                >
                  <div
                    className="event-color-indicator"
                    style={{ background: ev.color || "var(--accent)" }}
                  />
                  <div className="event-info">
                    <div className="event-title">{ev.title}</div>
                    <div className="event-time">
                      {ev.startTime} ~ {ev.endTime}
                      {ev.memo && ` · ${ev.memo}`}
                    </div>
                  </div>
                  <ChevronRight size={18} color="var(--text-muted)" />
                </div>
              ))
          )}
        </div>
      </div>

      {/* Event Add / Edit Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                {editEvent ? "일정 수정" : "새 일정 추가"}
              </div>
              <button className="modal-close-btn" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="modal-form">
              <div className="form-group">
                <label className="form-label">일정 제목</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="예: 알고리즘 스터디, 팀 미팅"
                  value={fTitle}
                  onChange={(e) => setFTitle(e.target.value)}
                  autoFocus
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">시작 시간</label>
                  <input
                    type="time"
                    className="form-input"
                    value={fStartTime}
                    onChange={(e) => setFStartTime(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">종료 시간</label>
                  <input
                    type="time"
                    className="form-input"
                    value={fEndTime}
                    onChange={(e) => setFEndTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">카테고리</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="예: 학습, 업무, 개인, 독서"
                  value={fCategory}
                  onChange={(e) => setFCategory(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">태그 색상</label>
                <div className="color-swatch-list">
                  {EVENT_COLOR_OPTIONS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      className={`color-swatch ${fColor === c.value ? "active" : ""}`}
                      style={{ background: c.value }}
                      onClick={() => setFColor(c.value)}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">메모 (선택)</label>
                <textarea
                  className="form-textarea"
                  rows={2}
                  placeholder="준비물이나 주요 안건 메모"
                  value={fMemo}
                  onChange={(e) => setFMemo(e.target.value)}
                />
              </div>

              <div className="modal-actions">
                {editEvent && (
                  <button
                    type="button"
                    className="btn-pill btn-danger btn-sm"
                    onClick={handleDelete}
                    style={{ marginRight: "auto" }}
                  >
                    <Trash2 size={14} />
                    삭제
                  </button>
                )}
                <button
                  type="button"
                  className="btn-pill btn-secondary btn-sm"
                  onClick={() => setModalOpen(false)}
                >
                  취소
                </button>
                <button type="submit" className="btn-pill btn-primary btn-sm">
                  {editEvent ? "수정 완료" : "추가"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

