import SiteHeader from "@/components/site-header";
import Link from "next/link";
import { getTrustedSupabaseServerClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const supabase = getTrustedSupabaseServerClient();
  const { data: liveRows, error } = supabase
    ? await supabase.from("projects")
      .select("id,title,category,short_description,image_url,funding_goal_lamports,contributions(amount_lamports,verified_at)")
      .in("status", ["approved", "funding", "funded", "completed"])
      .order("created_at", { ascending: false })
    : { data: null, error: null };
  const visibleProjects = !error && liveRows
    ? liveRows.map((project) => ({
      id: project.id,
      title: project.title,
      category: project.category,
      description: project.short_description,
      goal: `${(Number(project.funding_goal_lamports) / 1_000_000_000).toLocaleString()} SOL`,
      raised: `${((project.contributions || []).filter((item: { verified_at: string | null }) => item.verified_at).reduce((total: number, item: { amount_lamports: number }) => total + Number(item.amount_lamports), 0) / 1_000_000_000).toLocaleString()} SOL`,
      image: project.image_url || "https://images.unsplash.com/photo-1538300342682-cf57afb97285?auto=format&fit=crop&w=700&q=80",
    }))
    : [];

  return (
    <main>
      <SiteHeader />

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
          {error ? (
            <div className="emptyProjectState"><h3>Projects are temporarily unavailable.</h3><p>Please try again shortly.</p></div>
          ) : visibleProjects.length ? visibleProjects.map((project) => (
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

                <div className="projectFunding">
                  <strong>{project.raised} verified</strong>
                  <span>{project.goal} goal</span>
                </div>

                <Link
                  href={`/projects/${project.id}`}
                  className="textLink"
                >
                  View project →
                </Link>
              </div>
            </article>
          )) : (
            <div className="emptyProjectState"><h3>No projects are open for funding yet.</h3><p>Approved community projects will appear here.</p><Link className="textLink" href="/register">Start a project →</Link></div>
          )}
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
