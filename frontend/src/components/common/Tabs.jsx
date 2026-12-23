import { cn } from "../../utils/cn.js";

// <Tabs tabs={[{ key: "all", label: "All" }, { key: "Pending", label: "Pending" }]} active={tab} onChange={setTab} />
export default function Tabs({ tabs, active, onChange }) {
  return (
    <div className="tabs mb-4" role="tablist">
      {tabs.map((t) => (
        <button key={t.key} type="button" role="tab" aria-selected={active === t.key} onClick={() => onChange(t.key)} className={cn("tab", active === t.key && "tab-active")}>
          {t.label}
        </button>
      ))}
    </div>
  );
}
