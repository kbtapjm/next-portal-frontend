export default function UpcomingPage({ title, description }: { title: string; description: string }) {
  return <section className="rounded-xl border border-line bg-white px-6 py-16 text-center" aria-live="polite">
    <span className="inline-block rounded-full bg-[#edf3e9] px-3 py-1 text-xs font-semibold text-portal-green">준비 중</span>
    <h1 className="mt-4 text-2xl font-bold tracking-tight">{title}</h1>
    <p className="mx-auto mt-3 max-w-md text-sm leading-6 break-keep text-muted">{description}</p>
  </section>;
}
