import { pathTo } from "../logic/graphIndex";
import { cameraControl } from "../scene/control";
import { useStore } from "../store";
import s from "./ui.module.css";

export function TopBar({
  onWorkspace,
  workspaceOpen,
}: {
  onWorkspace: () => void;
  workspaceOpen: boolean;
}) {
  const index = useStore((state) => state.index);
  const scope = useStore((state) => state.scope);
  const theme = useStore((state) => state.theme);
  const left = useStore((state) => state.left);
  const { setScope, toggleTheme, setLeft, select } = useStore.getState();
  if (!index) return null;
  const path = scope ? pathTo(index, scope) : [];
  return (
    <header className={s.topbar}>
      <span className={s.brand}>
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M3 22 12 3l9 19" />
          <circle cx="12" cy="16.5" r="2" fill="currentColor" stroke="none" />
        </svg>{" "}
        ARCHEION
      </span>
      <nav className={s.crumbs} aria-label="Location on the map">
        <ol>
          <li>
            <button
              type="button"
              className={s.crumb}
              aria-current={scope === null ? "location" : undefined}
              onClick={() => {
                setScope(null);
                select(null);
                cameraControl.fit();
              }}
            >
              {index.graph.workspace.name}
            </button>
          </li>
          {path.map((id) => (
            <li key={id}>
              <button
                type="button"
                className={s.crumb}
                aria-current={id === scope ? "location" : undefined}
                onClick={() => {
                  setScope(id);
                  select({ type: "part", id });
                }}
              >
                {index.parts.get(id)?.name}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <span className={s.atlas}>Atlas</span>
      <div className={s.tools}>
        <details className={s.moreMenu}>
          <summary aria-label="More options" title="More options">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
              <circle cx="3" cy="9" r="1.5" />
              <circle cx="9" cy="9" r="1.5" />
              <circle cx="15" cy="9" r="1.5" />
            </svg>
          </summary>
          <div>
            <button
              type="button"
              className={s.row}
              data-map-info
              aria-pressed={workspaceOpen}
              onClick={onWorkspace}
            >
              Map information
            </button>
            <button
              type="button"
              className={s.row}
              aria-label="Saved investigations"
              aria-pressed={left === "trails"}
              onClick={() => setLeft(left === "trails" ? "parts" : "trails")}
            >
              Saved views
            </button>
            <button
              type="button"
              className={s.row}
              aria-label={theme === "dark" ? "Use the light theme" : "Use the dark theme"}
              onClick={toggleTheme}
            >
              {theme === "dark" ? "Light theme" : "Dark theme"}
            </button>
          </div>
        </details>
      </div>
    </header>
  );
}
