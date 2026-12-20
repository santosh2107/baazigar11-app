import "./Loader.css";

export function Loader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="loader">
      <div className="loader-spinner" />
      <span>{label}</span>
    </div>
  );
}
