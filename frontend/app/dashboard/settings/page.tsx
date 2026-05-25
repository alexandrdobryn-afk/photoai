export default function SettingsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-black text-ink-50 mb-1">
          Settings
        </h1>
        <p className="text-sm text-ink-400">
          Account and generation preferences will live here.
        </p>
      </div>

      <div className="card">
        <h2 className="font-display text-xl font-bold text-ink-50 mb-2">
          Pipeline defaults
        </h2>
        <p className="text-sm text-ink-400">
          The current MVP supports Flux2 API and Flux PuLID + LoRA from the generator page.
        </p>
      </div>
    </div>
  );
}
