import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { commitSnapshot } from "../../utils/timeMachine";

const NOTE_CATEGORIES = ["전체", "목표", "아이디어", "학습", "생각", "일상"];

export function NotesTab({ showToast }) {
  const [notes, setNotes] = useState(() => {
    try {
      const saved = localStorage.getItem("planor-user-notes");
      return saved
        ? JSON.parse(saved)
        : [
            {
              id: 1,
              title: "주간 핵심 마일스톤",
              category: "목표",
              content: "1. Planor UI 개편\n2. 순공 타이머 뽀모도로 루틴 유지\n3. 매일 30분 책 읽기",
              time: "오늘",
            },
            {
              id: 2,
              title: "효율적인 집중 루틴",
              category: "아이디어",
              content: "뽀모도로 25분 집중 후 5분간 물 마시고 눈 스트레칭하기.\n일정 관리는 캘린더 색상 태그를 적극 활용하자.",
              time: "어제",
            },
          ];
    } catch {
      return [];
    }
  });

  const saveNotes = (updated, label = "메모 변경") => {
    setNotes(updated);
    try {
      localStorage.setItem("planor-user-notes", JSON.stringify(updated));
      commitSnapshot(label);
    } catch (err) {
      console.warn("Notes save error:", err);
    }
  };

  const [activeCategory, setActiveCategory] = useState("전체");
  const [modalOpen, setModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("아이디어");
  const [newContent, setNewContent] = useState("");

  const handleCreateNote = (e) => {
    e.preventDefault();
    if (!newTitle.trim() && !newContent.trim()) return;
    const now = new Date();
    const dateStr = `${now.getMonth() + 1}월 ${now.getDate()}일`;

    const note = {
      id: Date.now(),
      title: newTitle.trim() || "제목 없는 메모",
      category: newCategory,
      content: newContent.trim(),
      time: dateStr,
    };

    saveNotes([note, ...notes], "노트 추가");
    setNewTitle("");
    setNewContent("");
    setModalOpen(false);
    showToast?.("새 노트가 작성되었습니다.");
  };

  const handleDeleteNote = (id) => {
    saveNotes(notes.filter((n) => n.id !== id), "노트 삭제");
    showToast?.("노트가 삭제되었습니다.");
  };

  const filteredNotes =
    activeCategory === "전체"
      ? notes
      : notes.filter((n) => n.category === activeCategory);

  return (
    <div className="tab-content-enter notes-container">
      {/* Category Pills & Add Button */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div className="notes-categories-bar">
          {NOTE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`category-chip ${activeCategory === cat ? "active" : ""}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          className="btn-pill btn-primary btn-sm"
          style={{ flexShrink: 0 }}
          onClick={() => setModalOpen(true)}
        >
          <Plus size={15} />새 메모
        </button>
      </div>

      {/* Notes Grid */}
      <div className="notes-grid">
        {filteredNotes.length === 0 ? (
          <div className="glass-card" style={{ gridColumn: "1 / -1", padding: "40px 20px", textAlign: "center", color: "var(--text-muted)", fontSize: 13.5 }}>
            등록된 노트가 없습니다. 새 메모 버튼을 눌러 자유롭게 기록해보세요!
          </div>
        ) : (
          filteredNotes.map((note) => (
            <div key={note.id} className="note-card">
              <div className="note-header">
                <span className="note-category-badge">{note.category}</span>
                <button
                  onClick={() => handleDeleteNote(note.id)}
                  style={{ background: "transparent", color: "var(--text-muted)", padding: 2, cursor: "pointer", border: "none" }}
                  title="삭제"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div className="note-title">{note.title}</div>
              <div className="note-body">{note.content}</div>

              <div className="note-footer">
                <span>{note.time}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* New Note Modal */}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="section-title">새 노트 작성</div>

            <form onSubmit={handleCreateNote} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6, display: "block" }}>
                  제목
                </label>
                <div className="input-wrap">
                  <input
                    type="text"
                    placeholder="노트 제목 입력..."
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6, display: "block" }}>
                  카테고리
                </label>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {["목표", "아이디어", "학습", "생각", "일상"].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewCategory(c)}
                      style={{
                        padding: "6px 14px",
                        borderRadius: 9999,
                        fontSize: 12,
                        fontWeight: 700,
                        border: "1px solid var(--card-border)",
                        background: newCategory === c ? "var(--accent)" : "var(--card-bg)",
                        color: newCategory === c ? "var(--accent-contrast)" : "var(--text-secondary)",
                        cursor: "pointer",
                      }}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6, display: "block" }}>
                  내용
                </label>
                <div className="input-wrap" style={{ alignItems: "flex-start" }}>
                  <textarea
                    rows={6}
                    placeholder="내용을 자유롭게 적어보세요..."
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    style={{ resize: "vertical" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 6 }}>
                <button
                  type="button"
                  className="btn-pill btn-ghost btn-sm"
                  onClick={() => setModalOpen(false)}
                >
                  취소
                </button>
                <button type="submit" className="btn-pill btn-primary btn-sm">
                  저장하기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

