import { I } from "../lib/icons";
import type { PageId } from "../state/types";

interface SidebarItem {
  id: PageId;
  label: string;
  icon: React.ReactNode;
  badge?: string;
}

export function Sidebar({
  page,
  onPage,
  badges = {},
  activeModelLabel,
}: {
  page: PageId;
  onPage: (page: PageId) => void;
  badges?: Partial<Record<PageId, string>>;
  activeModelLabel: string;
}) {
  const sections: Array<{ title: string; items: SidebarItem[] }> = [
    {
      title: "Work",
      items: [
        {
          id: "inbox",
          label: "Inbox",
          icon: <I.upload width={14} height={14} />,
          badge: badges.inbox,
        },
        {
          id: "history",
          label: "History",
          icon: <I.clock width={14} height={14} />,
        },
      ],
    },
    {
      title: "Setup",
      items: [
        {
          id: "models",
          label: "Models",
          icon: <I.cpu width={14} height={14} />,
        },
        {
          id: "diag",
          label: "System check",
          icon: <I.package width={14} height={14} />,
          badge: badges.diag,
        },
        {
          id: "prefs",
          label: "Preferences",
          icon: <I.cog width={14} height={14} />,
        },
      ],
    },
  ];

  return (
    <div
      style={{
        width: 220,
        flexShrink: 0,
        borderRight: "0.5px solid var(--line)",
        background: "oklch(from var(--window) calc(l - 0.01) c h)",
        display: "flex",
        flexDirection: "column",
        paddingTop: 8,
      }}
    >
      {sections.map((sec, i) => (
        <div
          key={sec.title}
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: i > 0 ? 14 : 4,
          }}
        >
          <div
            style={{
              padding: "6px 18px 4px",
              fontSize: 10.5,
              fontWeight: 700,
              color: "var(--text-3)",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
            }}
          >
            {sec.title}
          </div>
          {sec.items.map((it) => {
            const active = page === it.id;
            return (
              <button
                key={it.id}
                onClick={() => onPage(it.id)}
                type="button"
                style={{
                  appearance: "none",
                  textAlign: "left",
                  background: active ? "var(--accent-2)" : "transparent",
                  color: active ? "var(--accent)" : "var(--text)",
                  border: 0,
                  font: "inherit",
                  cursor: "default",
                  display: "flex",
                  alignItems: "center",
                  gap: 9,
                  margin: "0 8px",
                  padding: "6px 10px",
                  borderRadius: 6,
                  fontSize: 12.5,
                  fontWeight: active ? 600 : 500,
                  position: "relative",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    color: active ? "var(--accent)" : "var(--text-2)",
                  }}
                >
                  {it.icon}
                </span>
                <span>{it.label}</span>
                <span style={{ flex: 1 }} />
                {it.badge && (
                  <span
                    style={{
                      background: active ? "var(--accent)" : "var(--panel-2)",
                      color: active ? "white" : "var(--text-2)",
                      fontSize: 10,
                      fontWeight: 600,
                      padding: "1px 6px",
                      borderRadius: 8,
                      minWidth: 18,
                      textAlign: "center",
                    }}
                  >
                    {it.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}
      <div style={{ flex: 1 }} />
      <div
        style={{
          margin: 10,
          padding: 10,
          borderRadius: 8,
          background: "var(--panel)",
          border: "0.5px solid var(--line)",
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        <div
          style={{
            fontSize: 10.5,
            color: "var(--text-3)",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            fontWeight: 600,
          }}
        >
          Active model
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div className="dot ok" />
          <div className="mono" style={{ fontSize: 12, fontWeight: 600 }}>
            {activeModelLabel}
          </div>
        </div>
        <div style={{ fontSize: 11, color: "var(--text-3)" }}>
          Metal · zh bias on
        </div>
      </div>
    </div>
  );
}
