import type { JobStatus } from '../../services/jobService';

const STATUS_CONFIG: Record<JobStatus, { label: string; className: string; dot?: string }> = {
  pending:    { label: 'Pending',    className: 'bg-gray-900/80 text-gray-400 border-gray-700/50',   dot: 'bg-gray-500' },
  compiling:  { label: 'Compiling', className: 'bg-amber-950/80 text-amber-300 border-amber-700/40', dot: 'bg-amber-400 animate-pulse' },
  generating: { label: 'Rendering', className: 'bg-blue-950/80 text-blue-300 border-blue-700/40',    dot: 'bg-blue-400 animate-pulse' },
  completed:  { label: 'Done',      className: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/40', dot: 'bg-emerald-400' },
  failed:     { label: 'Failed',    className: 'bg-red-950/80 text-red-300 border-red-700/40',       dot: 'bg-red-400' },
};

interface Props {
  status: JobStatus;
}

export function GenerationStatus({ status }: Props) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.failed;
  if (status === 'completed') return null; // Don't clutter completed images with a badge
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium border backdrop-blur-sm ${config.className}`}>
      {config.dot && <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />}
      {config.label}
    </span>
  );
}
