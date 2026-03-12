import { CategoryCardSkeleton } from "@/components/ui/CategoryCardSkeleton";

export default function Loading() {
  return (
    <section className="home">
      <div className="home__intro">
        <p className="home__eyebrow">AI Knowledge Hub</p>
        <h1 className="home__title">Tools and guides for the team.</h1>
        <p className="home__copy">Development and Life, organized in one place.</p>
      </div>

      <div className="category-grid">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <CategoryCardSkeleton key={i} />
        ))}
      </div>
    </section>
  );
}
