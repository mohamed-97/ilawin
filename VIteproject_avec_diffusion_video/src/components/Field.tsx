import type { JSX, ChangeEvent } from "react";

type FieldProps = { 
  icon: JSX.Element; 
  placeholder: string; 
  type?: string;
  name?: string;
  value?: string;
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
};

export default function Field({ 
  icon, 
  placeholder, 
  type = "text", 
  name,
  value, 
  onChange,
  required 
}: FieldProps) {
  return (
    <label className="block">
      <div className="flex items-center gap-3 rounded-3xl border border-white/15 bg-white/10 backdrop-blur-xl px-4 py-4 shadow-soft">
        <span>{icon}</span>
        <input
          type={type}
          name={name}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          required={required}
          className="w-full bg-transparent outline-none text-white placeholder:text-white/70"
        />
      </div>
    </label>
  );
}