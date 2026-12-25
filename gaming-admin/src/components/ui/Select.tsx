import type { SelectHTMLAttributes } from "react";
import "./Input.css";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: readonly string[];
}

export function Select({ label, options, id, className, ...rest }: SelectProps) {
  return (
    <div className="input-group">
      {label && <label htmlFor={id}>{label}</label>}
      <select id={id} className={`input ${className ?? ""}`} {...rest}>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </div>
  );
}
