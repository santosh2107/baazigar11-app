import { Card } from "./Card";

export function PlaceholderPage({ title, description }: { title: string; description: string }) {
  return (
    <Card title={title}>
      <div style={{ textAlign: "center", padding: "32px 0", color: "var(--color-text-muted)" }}>
        <p style={{ fontSize: 15, marginBottom: 8 }}>{description}</p>
        <p style={{ fontSize: 13 }}>
          🚧 Sprint 1 scaffold — this module ships with mock data in a later sprint.
        </p>
      </div>
    </Card>
  );
}
