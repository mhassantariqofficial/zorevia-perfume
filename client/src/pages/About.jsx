import usePageTitle from "../hooks/usePageTitle";

const About = () => {
  usePageTitle("About us", "Learn about Zorevia, premium men's fragrances crafted with elegance.");

  return (
    <section className="mx-auto max-w-3xl px-4 py-16">
      <p className="text-center text-xs uppercase tracking-[0.4em] text-muted">Our story</p>
      <h1 className="mt-3 text-center text-5xl text-gold">About Zorevia</h1>
      <div className="mt-8 space-y-5 text-neutral-300">
        <p>
          Zorevia was created for men who believe that a fragrance is more than a scent. It is a
          signature, a memory and a statement that speaks before you do.
        </p>
        <p>
          Each Zorevia perfume is composed with carefully selected notes, from fresh citrus and
          aquatic accords to deep woods, amber and rich oud, and presented in a bottle designed to
          feel as luxurious as it smells.
        </p>
        <p>
          Our collection (Élan, Intense, Vantage, Legacy, Noir and Oud) offers a character for every
          personality and every occasion. Zorevia, the essence of elegance.
        </p>
      </div>
    </section>
  );
};

export default About;
