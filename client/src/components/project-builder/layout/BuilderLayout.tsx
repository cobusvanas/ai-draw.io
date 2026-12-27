import type { ReactNode } from 'react';

interface BuilderLayoutProps {
  form: ReactNode;
  output: ReactNode;
}

export function BuilderLayout({ form, output }: BuilderLayoutProps) {
  return (
    <div className="h-full overflow-y-auto">
      {form}
      {output}
    </div>
  );
}
