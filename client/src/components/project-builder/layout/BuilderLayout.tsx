import type { ReactNode } from 'react';

interface BuilderLayoutProps {
  form: ReactNode;
  output: ReactNode;
}

export function BuilderLayout({ form, output }: BuilderLayoutProps) {
  return (
    <div className="flex flex-col lg:flex-row h-full overflow-hidden">
      {/* Left: scrollable form */}
      <div className="flex-1 min-w-0 overflow-y-auto order-2 lg:order-1">
        {form}
      </div>
      {/* Right: output panel */}
      <div className="w-full lg:w-96 shrink-0 border-t border-gray-800 lg:border-t-0 lg:border-l order-1 lg:order-2 lg:overflow-y-auto">
        {output}
      </div>
    </div>
  );
}
