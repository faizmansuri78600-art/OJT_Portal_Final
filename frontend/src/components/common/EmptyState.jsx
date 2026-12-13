export default function EmptyState({ text = "Nothing to show yet." }) {
  return <div className="state-box">{text}</div>;
}
