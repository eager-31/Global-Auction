export default function Hero() {
  return (
    <section className="shell py-14 sm:py-20">
      <div className="grid items-end gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
        <div>
          <span className="kicker">Live marketplace</span>
          <h1 className="mt-5 text-[clamp(2.6rem,6vw,4.4rem)] leading-[1.04] tracking-tight">
            Exceptional objects.
            <br />
            <em className="italic text-ink-dim">Open to the world.</em>
          </h1>
        </div>
        <div className="border-t border-hair pt-6 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
          <p className="mb-5 text-ink-dim">
            Bid live on expertly selected pieces, with transparent histories and buyers from across
            the globe.
          </p>
          <a
            href="#closing"
            className="inline-flex items-center gap-2 border-b border-accent-line pb-1 text-[13.5px] tracking-wide text-accent transition-all hover:gap-3"
          >
            Explore live lots &#8599;
          </a>
        </div>
      </div>
    </section>
  );
}
