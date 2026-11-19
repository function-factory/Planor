import { useState, useEffect } from "react";
import {
  History,
  RotateCcw,
  X,
  HardDrive,
  Loader2,
  Clock,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import {
  getSnapshotHistory,
  restoreSnapshotById,
  undoTimeMachine,
  redoTimeMachine,
  commitSnapshot,
} from "../utils/timeMachine";

export function SyncIndicator({ showToast }) {
  const [saveStatus, setSaveStatus] = useState("saved"); // 'saving' | 'saved' | 'error'
  const [statusMsg, setStatusMsg] = useState("모든 변경사항이 로컬에 저장됨");
  const [modalOpen, setModalOpen] = useState(false);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    // Initial snapshot on mount
    commitSnapshot("세션 시작");
    setHistory(getSnapshotHistory());

    const handleStatus = (e) => {
      if (e.detail) {
        setSaveStatus(e.detail.status);
        setStatusMsg(e.detail.message);
      }
    };

    window.addEventListener("planor-save-status", handleStatus);
    return () => window.removeEventListener("planor-save-status", handleStatus);
  }, []);

  const openTimeMachine = () => {
    setHistory(getSnapshotHistory());
    setModalOpen(true);
  };

  const handleRestore = (id) => {
    if (!window.confirm("이 시점으로 데이터를 되돌리시겠습니까?")) return;
    const res = restoreSnapshotById(id);
    if (res.success) {
      showToast?.("⏱️ 선택한 시점으로 되돌아갔습니다.");
      setModalOpen(false);
      setTimeout(() => window.location.reload(), 500);
    } else {
      showToast?.(res.error || "복원 실패");
    }
  };

  const handleUndo = () => {
    const res = undoTimeMachine();
    if (res.success) {
      showToast?.(`↩️ '${res.snapshot.label}' 이전 시점으로 되돌림`);
      setTimeout(() => window.location.reload(), 400);
    } else {
      showToast?.(res.error);
    }
  };

  const handleRedo = () => {
    const res = redoTimeMachine();
    if (res.success) {
      showToast?.(`↪️ '${res.snapshot.label}' 최신 시점으로 다시 실행`);
      setTimeout(() => window.location.reload(), 400);
    } else {
      showToast?.(res.error);
    }
  };

  return (
    <>
      {/* Real-time Google Drive-style Save Pill */}
      <div
        className="realtime-sync-pill"
        onClick={openTimeMachine}
        title="클릭하여 타임머신(영구 버전 히스토리) 열기"
      >
        {saveStatus === "saving" ? (
          <Loader2 size={13} className="spin-icon" color="var(--apple-orange)" />
        ) : (
          <HardDrive size={13} color="var(--apple-green)" />
        )}
        <span className="sync-status-text">
          {statusMsg}
        </span>
        <span className="timemachine-tag">타임머신</span>
      </div>

      {/* Persistent Time Machine Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div
            className="modal-card timemachine-modal"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 540 }}
          >
            <div className="modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <History size={18} color="var(--apple-blue)" />
                <div className="modal-title">타임머신 (영구 버전 기록)</div>
              </div>
              <button className="modal-close-btn" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: "0 22px 14px", fontSize: 12.5, color: "var(--text-muted)", lineHeight: 1.5 }}>
              구글 드라이브 및 애플 타임머신처럼, 창을 껐다 켜도 과거의 각 작업 시점으로 즉시 되돌아갈 수 있습니다.
            </div>

            {/* Quick Undo / Redo Bar */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 18px",
                margin: "0 22px 14px",
                borderRadius: "var(--radius-sm)",
                background: "var(--input-bg)",
                border: "1px solid var(--card-border)",
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                <Clock size={13} />
                <span>빠른 되돌리기</span>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button
                  className="btn-pill btn-secondary btn-sm"
                  style={{ padding: "4px 10px", fontSize: 11.5 }}
                  onClick={handleUndo}
                  title="이전 시점으로 뒤로가기"
                >
                  <ArrowLeft size={12} />
                  <span>실행 취소</span>
                </button>
                <button
                  className="btn-pill btn-secondary btn-sm"
                  style={{ padding: "4px 10px", fontSize: 11.5 }}
                  onClick={handleRedo}
                  title="앞선 시점으로 다시 실행"
                >
                  <span>다시 실행</span>
                  <ArrowRight size={12} />
                </button>
              </div>
            </div>

            {/* Snapshot List */}
            <div
              style={{
                maxHeight: 340,
                overflowY: "auto",
                padding: "0 22px 20px",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              {history.length === 0 ? (
                <div style={{ textAlign: "center", padding: "30px 10px", color: "var(--text-muted)", fontSize: 13 }}>
                  아직 기록된 스냅샷이 없습니다.
                </div>
              ) : (
                history.map((snap, idx) => (
                  <div
                    key={snap.id}
                    className="timemachine-item-card"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "12px 14px",
                      borderRadius: "var(--radius-sm)",
                      background: idx === 0 ? "rgba(52, 199, 89, 0.08)" : "var(--card-bg)",
                      border: idx === 0 ? "1px solid rgba(52, 199, 89, 0.3)" : "1px solid var(--card-border)",
                      transition: "all var(--transition-fast)",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>
                          {snap.label}
                        </span>
                        {idx === 0 && (
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 800,
                              padding: "2px 6px",
                              borderRadius: 9999,
                              background: "var(--apple-green)",
                              color: "#ffffff",
                            }}
                          >
                            현재 시점
                          </span>
                        )}
                        <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
                          {new Date(snap.timestamp).toLocaleString([], {
                            month: "numeric",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                        {snap.summary || "체크포인트"}
                      </div>
                    </div>

                    {idx !== 0 && (
                      <button
                        className="btn-pill btn-secondary btn-sm"
                        style={{ padding: "5px 12px", fontSize: 11.5 }}
                        onClick={() => handleRestore(snap.id)}
                      >
                        <RotateCcw size={12} />
                        <span>되돌리기</span>
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

