import { cn } from "../../utils/cn.js";

// <Card title="Recent applications" actions={<Button size="sm">View all</Button>}>...</Card>
export default function Card({ title, actions, hover = false, className, children }) {
  return (
    <section className={cn("card", hover && "card-hover", className)}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title ? <h3 className="m-0">{title}</h3> : <span />}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
