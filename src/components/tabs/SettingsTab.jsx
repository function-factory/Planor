import { useRef, useState, useEffect } from "react";
import {
  Palette,
  Sliders,
  Type,
  Sun,
  AlertTriangle,
  Download,
  Upload,
  Check,
  Moon,
  Laptop,
  ShieldCheck,
  Lock,
  History,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  exportBackup,
  importBackup,
  checkBackupHealth,
  getAutoDailyBackupInfo,
  restoreAutoDailyBackup,
} from "../../utils/backup";
import {
  getSnapshotHistory,
  restoreSnapshotById,
} from "../../utils/timeMachine";

const LIGHT_ACCENT_PRESETS = [
  { name: "Black / Gray", color: "#1d1d1f" },
  { name: "Apple Blue", color: "#0071e3" },
  { name: "Emerald", color: "#34c759" },
  { name: "Amber", color: "#ff9500" },
  { name: "Purple", color: "#af52de" },
  { name: "Crimson", color: "#ff3b30" },
];

const DARK_ACCENT_PRESETS = [
  { name: "Pure White", color: "#ffffff" },
  { name: "Light Silver", color: "#e5e5ea" },
  { name: "Muted Gray", color: "#d1d1d6" },
  { name: "Warm Off-White", color: "#f2f2f7" },
];

export function SettingsTab({
  themeMode,
  setThemeMode,
  effectiveDark,
  accentColor,
  setAccentColor,
  bgTone,
  setBgTone,
  fontFamily,
  setFontFamily,
  showToast,
}) {
  const fileInputRef = useRef(null);
  const [backupHealth, setBackupHealth] = useState(() => checkBackupHealth());
  const [snapshots, setSnapshots] = useState(() => getSnapshotHistory());
  const [autoBackupInfo, setAutoBackupInfo] = useState(() => getAutoDailyBackupInfo());
  const [snapshotHistoryOpen, setSnapshotHistoryOpen] = useState(false);

  useEffect(() => {
    setBackupHealth(checkBackupHealth());
    setSnapshots(getSnapshotHistory());
    setAutoBackupInfo(getAutoDailyBackupInfo());
  }, []);

  const handleRestoreAutoDaily = () => {
    if (!window.confirm("오늘 자동 생성된 백업 시점으로 데이터를 복원하시겠습니까?")) return;
    const res = restoreAutoDailyBackup();
    if (res.success) {
      showToast?.(`✅ 자동 일일 백업(${res.count}개 항목)이 복원되었습니다.`);
      setTimeout(() => window.location.reload(), 600);
    } else {
      showToast?.(res.error || "복원 실패");
    }
  };

  const handleRestoreSnapshot = (id) => {
    if (!window.confirm("선택한 시점으로 데이터를 롤백 복원하시겠습니까? 현재 변경사항은 덮어씌워집니다.")) return;
    const res = restoreSnapshotById(id);
    if (res.success) {
      showToast?.("✅ 스냅샷 복원이 완료되었습니다.");
      setTimeout(() => window.location.reload(), 600);
    } else {
      showToast?.(res.error || "복원 실패");
    }
  };

  const clearAllData = () => {
    if (
      !window.confirm(
        "모든 데이터를 초기화하시겠습니까?\n체크리스트, 캘린더 일정, 순공 기록, 노트가 모두 삭제됩니다.\n초기화 전 '데이터 백업 다운로드'를 권장합니다."
      )
    )
      return;

    const keys = [
      "planor-daily-checklist-v1",
      "planor-v2-events",
      "planor-v2-study",
      "planor-v2-study-phase",
      "planor-v2-timer-mode",
      "planor-v2-subjects",
      "planor-user-notes",
      "planor-active-media",
    ];
    keys.forEach((k) => localStorage.removeItem(k));
    showToast?.("데이터가 초기화되었습니다.");
    setTimeout(() => window.location.reload(), 500);
  };

  const handleExport = () => {
    const res = exportBackup();
    if (res.success) {
      showToast?.("📦 전체 데이터 백업 파일이 다운로드되었습니다.");
    } else {
      showToast?.("백업 다운로드 실패: " + res.error);
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const res = await importBackup(file);
      showToast?.(`✅ ${res.count}개 항목이 성공적으로 복원되었습니다.`);
      setTimeout(() => window.location.reload(), 600);
    } catch (err) {
      showToast?.(err.message);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const accentPresets = effectiveDark ? DARK_ACCENT_PRESETS : LIGHT_ACCENT_PRESETS;

  return (
    <div className="tab-content-enter settings-section">
      {/* 1. Theme Setting */}
      <div className="glass-card">
        <div className="section-title" style={{ marginBottom: 14 }}>
          <Palette size={18} />
          화면 테마
        </div>

        <div className="segmented-control">
          {[
            { id: "system", label: "기기 설정 따름", icon: Laptop },
            { id: "light", label: "라이트 모드", icon: Sun },
            { id: "dark", label: "다크 모드 (순수 블랙)", icon: Moon },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`segmented-btn ${themeMode === item.id ? "active" : ""}`}
                onClick={() => setThemeMode(item.id)}
              >
                <Icon size={14} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div style={{ marginTop: 14, fontSize: 12.5, color: "var(--text-muted)", lineHeight: 1.5 }}>
          다크 모드는 Apple iOS 가이드에 따라 완전한 순수 블랙(#000) 배경 및 고대비 화이트 액센트로 렌더링됩니다.
        </div>
      </div>

      {/* 2. Accent Color Setting */}
      <div className="glass-card">
        <div className="section-title" style={{ marginBottom: 14 }}>
          <Sliders size={18} />
          포인트 색상
        </div>

        <div className="color-swatch-list">
          {accentPresets.map((preset) => {
            const isSelected = accentColor.toLowerCase() === preset.color.toLowerCase();
            return (
              <button
                key={preset.color}
                type="button"
                className={`color-swatch ${isSelected ? "active" : ""}`}
                style={{ background: preset.color }}
                onClick={() => setAccentColor(preset.color)}
                title={preset.name}
              >
                {isSelected && (
                  <Check
                    size={14}
                    color={preset.color === "#ffffff" || preset.color === "#f2f2f7" || preset.color === "#e5e5ea" ? "#000000" : "#ffffff"}
                    strokeWidth={3}
                  />
                )}
              </button>
            );
          })}
        </div>
        <div style={{ marginTop: 12, fontSize: 12, color: "var(--text-muted)" }}>
          {effectiveDark
            ? "다크 모드에서는 가독성을 위해 화이트/실버 톤이 적용되며 텍스트는 선명한 블랙으로 렌더링됩니다."
            : "라이트 모드에서 버튼 및 하이라이트에 사용되는 색상입니다."}
        </div>
      </div>

      {/* 3. Font Family Setting */}
      <div className="glass-card">
        <div className="section-title" style={{ marginBottom: 14 }}>
          <Type size={18} />
          글꼴 스타일
        </div>

        <div className="segmented-control">
          {[
            { id: "pretendard", label: "Pretendard" },
            { id: "system", label: "Apple System" },
            { id: "inter", label: "Inter" },
            { id: "mono", label: "Monospace" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              className={`segmented-btn ${fontFamily === f.id ? "active" : ""}`}
              onClick={() => setFontFamily(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Background Tone Setting */}
      <div className="glass-card">
        <div className="section-title" style={{ marginBottom: 14 }}>
          <Sun size={18} />
          배경 톤 (Subtle Tone)
        </div>

        <div className="segmented-control">
          {[
            { id: "default", label: "클래식 (Apple Gray/Black)" },
            { id: "slate", label: "쿨 슬레이트" },
            { id: "warm", label: "소프트 웜" },
          ].map((tone) => (
            <button
              key={tone.id}
              type="button"
              className={`segmented-btn ${bgTone === tone.id ? "active" : ""}`}
              onClick={() => setBgTone(tone.id)}
            >
              {tone.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5. Privacy, Security & Data Ownership (사용자 중심 온디바이스 보안) */}
      <div className="glass-card">
        <div className="section-title" style={{ marginBottom: 10 }}>
          <ShieldCheck size={18} color="var(--apple-green)" />
          개인정보 보호 및 데이터 보안 원칙 (Local-First)
        </div>

        <div style={{ fontSize: 13, lineHeight: 1.6, color: "var(--text-secondary)", marginBottom: 14 }}>
          <strong>Planor는 사용자의 프라이버시를 절대적으로 존중합니다.</strong> 귀하의 체크리스트, 공부 시간, 캘린더 일정, 메모 등 모든 개인 데이터는 <strong>오직 귀하의 컴퓨터(브라우저)에만 암호화 및 보관</strong>되며, 어떠한 외부 서버나 개발자에게도 일체 전송되거나 수집되지 않습니다.
        </div>

        <div
          style={{
            padding: "12px 16px",
            borderRadius: "var(--radius-sm)",
            background: "rgba(255, 149, 0, 0.08)",
            border: "1px solid rgba(255, 149, 0, 0.25)",
            fontSize: 12,
            lineHeight: 1.5,
            color: "var(--text-primary)",
            marginBottom: 16,
          }}
        >
          <div style={{ fontWeight: 700, color: "var(--apple-orange)", marginBottom: 4, display: "flex", alignItems: "center", gap: 5 }}>
            <AlertTriangle size={14} />
            데이터 관리 책임 및 유실 방지 안내
          </div>
          서버에 사용자 데이터를 일체 보관하지 않는 보안 구조상, 브라우저 캐시 삭제, 시크릿 모드 사용, 기기 포맷 등으로 발생한 데이터 손실은 서비스가 복구하거나 책임질 수 없습니다. 소중한 기록을 안전하게 지키기 위해 정기적으로 아래의 <strong>'백업 다운로드'</strong>를 실행해 두시기를 권장합니다.
        </div>

        {/* Backup Health Status Badge */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, padding: "10px 14px", borderRadius: "var(--radius-sm)", background: "var(--input-bg)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, fontWeight: 600 }}>
            <Lock size={15} color={backupHealth.needsBackup ? "var(--apple-orange)" : "var(--apple-green)"} />
            <span>
              {backupHealth.hasBackup
                ? `마지막 백업: ${backupHealth.lastDate} (${backupHealth.daysAgo}일 전)`
                : "아직 다운로드된 백업 파일이 없습니다."}
            </span>
          </div>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              padding: "3px 8px",
              borderRadius: 9999,
              background: backupHealth.needsBackup ? "var(--apple-orange-soft)" : "var(--apple-green-soft)",
              color: backupHealth.needsBackup ? "var(--apple-orange)" : "var(--apple-green)",
            }}
          >
            {backupHealth.needsBackup ? "백업 권장" : "안전 보관 중"}
          </span>
        </div>

        {/* Action Buttons */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 18 }}>
          <button className="btn-pill btn-primary btn-sm" onClick={handleExport}>
            <Download size={14} />
            <span>백업 다운로드 (.json)</span>
          </button>

          <button
            className="btn-pill btn-secondary btn-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={14} />
            <span>백업 파일 복원</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            style={{ display: "none" }}
            onChange={handleImportFile}
          />

          {autoBackupInfo.exists && (
            <button
              className="btn-pill btn-secondary btn-sm"
              onClick={handleRestoreAutoDaily}
              title={`오늘(${autoBackupInfo.date}) 자동 생성된 백업 시점으로 복원`}
            >
              <RotateCcw size={14} />
              <span>오늘 자동 백업 복원 ({autoBackupInfo.sizeKb}KB)</span>
            </button>
          )}
        </div>

        {/* Auto Snapshots History (접었다 폈다 가능한 미니멀 타임머신 기록) */}
        {snapshots.length > 0 && (
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid var(--card-border)" }}>
            <button
              type="button"
              onClick={() => setSnapshotHistoryOpen(!snapshotHistoryOpen)}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                padding: "4px 0",
                color: "var(--text-primary)",
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 7 }}>
                <History size={15} color="var(--accent)" />
                <span>스냅샷 히스토리 ({snapshots.length}개 보관 중)</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--text-muted)", fontSize: 12 }}>
                <span>{snapshotHistoryOpen ? "접기" : "펼쳐보기"}</span>
                {snapshotHistoryOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </div>
            </button>

            {snapshotHistoryOpen && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10, maxHeight: 220, overflowY: "auto" }}>
                {snapshots.map((snap) => (
                  <div
                    key={snap.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "8px 12px",
                      borderRadius: "var(--radius-xs)",
                      background: "var(--input-bg)",
                      fontSize: 12,
                    }}
                  >
                    <div>
                      <span style={{ fontWeight: 600 }}>{snap.label || "자동 저장"}</span>
                      <span style={{ color: "var(--text-muted)", marginLeft: 8 }}>
                        {new Date(snap.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <button
                      className="btn-pill btn-secondary btn-sm"
                      style={{ padding: "3px 10px", fontSize: 11 }}
                      onClick={() => handleRestoreSnapshot(snap.id)}
                      title="이 시점으로 데이터 되돌리기"
                    >
                      <RotateCcw size={11} />
                      복원
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Danger Zone: Reset */}
        <div className="setting-row" style={{ paddingTop: 16, marginTop: 16, borderTop: "1px solid var(--card-border)" }}>
          <div>
            <div className="setting-label-title" style={{ color: "var(--apple-red)" }}>전체 데이터 초기화</div>
            <div className="setting-label-desc">
              체크리스트, 캘린더 일정, 순공 기록, 메모가 모두 브라우저에서 영구 삭제됩니다.
            </div>
          </div>
          <button className="btn-pill btn-danger btn-sm" onClick={clearAllData}>
            초기화 실행
          </button>
        </div>
      </div>

      {/* 6. Application Info */}
      <div className="glass-card" style={{ padding: "18px 22px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 800 }}>Planor (플래너)</div>
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, padding: "4px 10px", borderRadius: 9999, background: "var(--input-bg)", color: "var(--text-muted)" }}>
            v3.2.0 Professional
          </span>
        </div>
      </div>
    </div>
  );
}

