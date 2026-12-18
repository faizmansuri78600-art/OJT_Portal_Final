
export default function PageHeader({
  title,
  subtitle,
  actions,
  className = "",
}) {
  return (
    <header className={`page-header ${className}`.trim()}>
      <div>
        <h1>{title}</h1>

        {subtitle && <p>{subtitle}</p>}
      </div>

      {actions && (
        <div className="page-header-actions">
          {actions}
        </div>
      )}
    </header>
  );
}
