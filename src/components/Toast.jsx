import { useState } from "react";

export function Toast({ msg }) {
  if (!msg) return null;
  return (
    <div
      style={{
        position: "fixed",
        bottom: 24,
        left: "50%",
        transform: "translateX(-50%)",
        background: "rgba(20, 20, 22, 0.92)",
        color: "#ffffff",
        backdropFilter: "blur(20px) saturate(180%)",
        WebkitBackdropFilter: "blur(20px) saturate(180%)",
        padding: "10px 20px",
        borderRadius: 9999,
        fontSize: 13,
        fontWeight: 600,
        boxShadow: "0 10px 30px rgba(0, 0, 0, 0.35)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        gap: 8,
        border: "1px solid rgba(255, 255, 255, 0.15)",
        animation: "fadeInPop 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      {msg}
    </div>
  );
}

export function useToast() {
  const [msg, setMsg] = useState("");
  const show = (m) => {
    setMsg(m);
    setTimeout(() => setMsg(""), 3000);
  };
  return [msg, show];
}

