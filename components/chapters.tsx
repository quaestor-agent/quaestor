export type Chapter = { id: string; title: string; body: React.ReactNode };

/** A long read: contents that stay in view on the left, chapters on the right. */
export function Chapters({ chapters, numbered }: { chapters: Chapter[]; numbered?: boolean }) {
  return (
    <div className="mx-auto grid max-w-[76rem] grid-cols-1 gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-20 lg:py-24">
      <nav aria-label="Contents" className="lg:sticky lg:top-28 lg:self-start">
        <ol className="space-y-2.5">
          {chapters.map((chapter, i) => (
            <li key={chapter.id}>
              <a href={`#${chapter.id}`} className="flex gap-3 text-muted-foreground hover:text-foreground">
                {numbered && <span className="w-5 pt-1 font-mono text-xs">{String(i + 1).padStart(2, "0")}</span>} {chapter.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <article className="space-y-16">
        {chapters.map((chapter, i) => (
          <section key={chapter.id} id={chapter.id} className="scroll-mt-28">
            <h2 className="font-heading text-[clamp(1.625rem,2.4vw,2rem)] leading-tight">
              {numbered && `${i + 1}. `}
              {chapter.title}
            </h2>
            <div className="mt-5 space-y-5 leading-relaxed text-muted-foreground [&>ol]:max-w-[68ch] [&>p]:max-w-[68ch] [&>ul]:max-w-[68ch]">
              {chapter.body}
            </div>
          </section>
        ))}
      </article>
    </div>
  );
}
