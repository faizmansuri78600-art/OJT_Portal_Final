// Slim footer, height 48px (h-footer), identical in every role.
export default function DashboardFooter() {
  return (
    <footer className="flex h-footer flex-none items-center justify-between gap-3 border-t border-line bg-surface px-5 text-caption font-medium text-muted">
      <span>&copy; {new Date().getFullYear()} AISC OJT Portal</span>
      <span className="hidden sm:inline">Abeda Inamdar Senior College, Department of BCA Science</span>
    </footer>
  );
}
