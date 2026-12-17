import { cn } from "../../utils/cn.js";

// Dashboard block with the light-blue header band (design v2.1).
//   <SectionCard icon={Briefcase} title="Current OJT" actions={<Link to={...}>View all</Link>}>...</SectionCard>
// Use it for dashboard blocks and detail sections. Use <Card> for forms and tables.
export default function SectionCard({ icon: Icon, title, actions, className, bodyClassName, children }) {
  return (
    <section className={cn("section-card", className)}>
      <div className="section-card-head">
        <h3 className="m-0 flex items-center gap-2.5 text-h3 text-heading">
          {Icon && <Icon size={20} className="text-link" aria-hidden="true" />}
          {title}
        </h3>
        {actions}
      </div>
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </section>
  );
}
