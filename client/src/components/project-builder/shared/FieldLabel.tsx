interface FieldLabelProps {
  label: string;
  required?: boolean;
  optional?: boolean;
  hint?: string;
}

export function FieldLabel({ label, required, optional, hint }: FieldLabelProps) {
  return (
    <div className="flex items-center gap-2 mb-1.5">
      <span className="text-xs font-medium text-gray-400">{label}</span>
      {required && (
        <span className="text-xs text-red-400/70">required</span>
      )}
      {optional && (
        <span className="text-xs text-gray-600">optional</span>
      )}
      {hint && (
        <span className="text-xs text-gray-600 ml-auto">{hint}</span>
      )}
    </div>
  );
}
