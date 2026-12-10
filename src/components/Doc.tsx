import type { Section } from "@/content/site";

export default function Doc({ eyebrow, title, intro, note, sections, anchors, children }: {
  eyebrow?: string;
  title: string;
  intro: string;
  note?: string;
  sections: Section[];
  // Give each section an id from its heading, for a table of contents.
  anchors?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <article className="mx-auto max-w-3xl px-6 md:px-12 py-14">
      {eyebrow && <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-accent">{eyebrow}</p>}
      <h1 className="text-balance font-serif text-5xl font-bold tracking-tight md:text-6xl">{title}</h1>
      <p className="mt-5 text-xl leading-relaxed text-ink/75">{intro}</p>
      {note && <p className="mt-2 text-sm text-muted">{note}</p>}
      {children}
      {sections.map(([heading, ...paragraphs]) => (
        <section key={heading} id={anchors ? heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : undefined} className="mt-10 scroll-mt-28 border-t border-white/10 pt-8">
          <h2 className="text-2xl font-semibold">{heading}</h2>
          {paragraphs.map((p) => <p key={p} className="mt-2 text-lg leading-relaxed text-ink/90">{p}</p>)}
        </section>
      ))}
    </article>
  );
}
