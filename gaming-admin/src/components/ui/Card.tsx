import type { PropsWithChildren, ReactNode } from "react";
import "./Card.css";

interface CardProps extends PropsWithChildren {
  title?: string;
  action?: ReactNode;
  className?: string;
}

export function Card({ title, action, children, className }: CardProps) {
  return (
    <div className={`card ${className ?? ""}`}>
      {(title || action) && (
        <div className="card-header">
          {title && <h3>{title}</h3>}
          {action}
        </div>
      )}
      <div className="card-body">{children}</div>
    </div>
  );
}
