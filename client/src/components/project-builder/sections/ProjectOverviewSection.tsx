interface ProjectOverviewSectionProps {
  name: string;
  clientName: string;
  onNameChange: (v: string) => void;
  onClientNameChange: (v: string) => void;
}

export function ProjectOverviewSection({
  name,
  clientName,
  onNameChange,
  onClientNameChange,
}: ProjectOverviewSectionProps) {
  return (
    <div>
      <input
        type="text"
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
        placeholder="Project name"
        className="w-full bg-transparent border-0 border-b border-gray-800 pb-1 text-2xl font-bold text-gray-100 placeholder-gray-700 focus:outline-none focus:border-indigo-500 transition-colors"
      />
      <input
        type="text"
        value={clientName}
        onChange={(e) => onClientNameChange(e.target.value)}
        placeholder="Client name (optional)"
        className="w-full mt-1.5 bg-transparent border-0 border-b border-gray-800/50 pb-1 text-sm text-gray-400 placeholder-gray-700 focus:outline-none focus:border-indigo-500/50 transition-colors"
      />
    </div>
  );
}
