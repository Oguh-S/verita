import BrandLockup from "@/components/brand-lockup";
import Link from "next/link";
import { getTrustedSupabaseServerClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

const projects = [
  {
    id: 1,
    title: "Clean Water for Every Community",
    category: "Community Development",
    description:
      "Improving access to safe and reliable drinking water for underserved communities.",
    raised: "0.01 SOL",
    goal: "5 SOL",
    progress: 0.2,
    image:
      "https://images.unsplash.com/photo-1538300342682-cf57afb97285?auto=format&fit=crop&w=700&q=80",
  },
  {
    id: 2,
    title: "Creating Opportunities Through Education",
    category: "Education",
    description:
      "Supporting underserved students with learning materials and better educational opportunities.",
    raised: "0 SOL",
    goal: "3 SOL",
    progress: 0,
    image:
      "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=700&q=80",
  },
  {
    id: 3,
    title: "A Greener Future Starts Today",
    category: "Environment",
    description:
      "Encouraging environmental restoration through tree planting and sustainable community practices.",
    raised: "0 SOL",
    goal: "4 SOL",
    progress: 0,
    image:
      "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=700&q=80",
  },
  {
    id: 4,
    title: "Community Health Outreach",
    category: "Healthcare",
    description:
      "Expanding access to basic healthcare services and health education in underserved communities.",
    raised: "0 SOL",
    goal: "20 SOL",
    progress: 0,
    image:
      "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=700&q=80",
  },
  {
    id: 5,
    title: "Youth Skills Development",
    category: "Youth Development",
    description:
      "Equipping young people with practical digital and vocational skills for future employment.",
    raised: "0 SOL",
    goal: "10 SOL",
    progress: 0,
    image:
      "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=700&q=80",
  },
  {
    id: 6,
    title: "Food Support for Vulnerable Families",
    category: "Food Security",
    description:
      "Helping vulnerable households access essential food supplies and community support.",
    raised: "0 SOL",
    goal: "8 SOL",
    progress: 0,
    image:
      "https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=700&q=80",
  },
];

export default async function ProjectsPage() {
  const supabase = getTrustedSupabaseServerClient();
  const { data: liveRows, error } = supabase
    ? await supabase.from("projects")
      .select("id,title,category,short_description,image_url,funding_goal_lamports,contributions(amount_lamports,verified_at)")
      .in("status", ["approved", "funding", "funded", "completed"])
      .order("created_at", { ascending: false })
    : { data: null, error: null };
  const visibleProjects = !error && liveRows?.length
    ? liveRows.map((project) => ({
      id: project.id,
      title: project.title,
      category: project.category,
      description: project.short_description,
      goal: `${(Number(project.funding_goal_lamports) / 1_000_000_000).toLocaleString()} SOL`,
      raised: `${((project.contributions || []).filter((item: { verified_at: string | null }) => item.verified_at).reduce((total: number, item: { amount_lamports: number }) => total + Number(item.amount_lamports), 0) / 1_000_000_000).toLocaleString()} SOL`,
      image: project.image_url || "https://images.unsplash.com/photo-1538300342682-cf57afb97285?auto=format&fit=crop&w=700&q=80",
      live: true as const,
    }))
    : projects.map((project) => ({ ...project, live: false as const }));

  return (
    <main>
      <nav className="navbar">
        <BrandLockup className="logo" />

        <div className="navLinks">
          <Link href="/about">About</Link>
          <Link href="/projects">Explore projects</Link>
          <Link href="/how-it-works">How it works</Link>
        </div>

        <div className="navActions">
          <Link href="/login" className="loginButton">Log in</Link>
          <Link href="/register" className="navButton">
            Get involved ↗
          </Link>
        </div>
      </nav>

      <section className="projectsSection">
        <div className="sectionHeading">
          <div>
            <span className="eyebrow">COMMUNITY IMPACT</span>
            <h2>Explore meaningful projects.</h2>
            <p>
              Discover initiatives creating change and see how
              transparent funding can make a difference.
            </p>
          </div>
        </div>

        <div className="projectGrid">
          {visibleProjects.map((project) => (
            <article className="projectCard" key={project.id}>
              <div
                className="projectImage"
                style={{
                  backgroundImage: `url("${project.image}")`,
                }}
              >
                <span className="projectCategory">
                  {project.category}
                </span>
              </div>

              <div className="projectInfo">
                <h3>{project.title}</h3>

                <p>{project.description}</p>

                {"live" in project && project.live ? (
                  <div className="projectFunding">
                    <strong>{project.raised} verified</strong>
                    <span>{project.goal} goal</span>
                  </div>
                ) : (
                  <>
                    <div className="projectFunding">
                      <strong>{project.raised}</strong>
                      <span>raised of {project.goal} goal</span>
                    </div>
                    <div className="projectProgress"><div style={{ width: `${project.progress}%` }} /></div>
                  </>
                )}

                <Link
                  href={`/projects/${project.id}`}
                  className="textLink"
                >
                  View project →
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer className="footer">
        <div className="footerBottom">
          <span>
            © 2026 Verita. Built for meaningful impact.
          </span>
        </div>
      </footer>
    </main>
  );
}
