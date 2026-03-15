import type { JobStatus } from '../../services/jobService';

const STATUS_CONFIG: Record<JobStatus, { label: string; className: string }> = {
  pending:    { label: 'Pending',    className: 'bg-gray-800 text-gray-400' },
  compiling:  { label: 'Compiling', className: 'bg-yellow-900/40 text-yellow-400' },
  generating: { label: 'Generating', className: 'bg-blue-900/40 text-blue-400' },
  completed:  { label: 'Done',      className: 'bg-green-900/40 text-green-400' },
  failed:     { label: 'Failed',    className: 'bg-red-900/40 text-red-400' },
};

interface Props {
  status: JobStatus;
}

export function GenerationStatus({ status }: Props) {
  const { label, className } = STATUS_CONFIG[status] ?? STATUS_CONFIG.failed;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${className}`}>
      {label}
    </span>
  );
}
