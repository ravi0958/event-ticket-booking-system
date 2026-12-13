import { Ticket } from 'lucide-react';

export default function Brand() {
  return (
    <span className="flex items-center gap-2.5 text-base font-bold tracking-tight">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white">
        <Ticket size={18} strokeWidth={1.5} />
      </span>
      Box Office
    </span>
  );
}
