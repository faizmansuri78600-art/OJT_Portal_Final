
export default function Card({
  title,
  actions,
  className = "",
  children,
}) {
  return (
    <section className={`card ${className}`.trim()}>
      {(title || actions) && (
        <div className="row-between">
          {title && <h3>{title}</h3>}
          {actions && <div>{actions}</div>}
        </div>
      )}

      {children}
    </section>
  );
}
