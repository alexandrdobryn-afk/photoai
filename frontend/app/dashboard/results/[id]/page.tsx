import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function ResultDetailPage({
  params,
}: {
  params: { id: string };
}) {
  return (
    <div className="space-y-8">
      <Link href="/dashboard/results" className="btn-ghost inline-flex">
        <ArrowLeft size={16} />
        Results
      </Link>

      <div className="card">
        <p className="text-xs font-mono uppercase tracking-widest text-accent mb-3">
          Generation result
        </p>
        <h1 className="font-display text-3xl font-black text-ink-50 mb-2">
          Result details
        </h1>
        <p className="text-sm text-ink-400">
          Result ID: {params.id}
        </p>
      </div>
    </div>
  );
}
