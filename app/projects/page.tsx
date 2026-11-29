import SiteHeader from "@/components/site-header";
import Link from "next/link";
import { getTrustedSupabaseServerClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const supabase = getTrustedSupabaseServerClient();
  const result = supabase
    ? await supabase.from("projects")
      .select("id,title,category,short_description,image_url,funding_goal_lamports,contributions(amount_lamports,verified_at)")
      .in("status", ["approved", "funding", "funded", "completed"])
      .order("created_at", { ascending: false })
    : { data: null, error: null };
  const projects = !result.error && result.data
    ? result.data.map((project) => {
      const raised = (project.contributions || [])
        .filter((item) => item.verified_at)
        .reduce((total, item) => total + Number(item.amount_lamports), 0);
      const goal = Number(project.funding_goal_lamports);
      return {
        ...project,
        raisedSol: (raised / 1_000_000_000).toLocaleString(),
        goalSol: (goal / 1_000_000_000).toLocaleString(),
        progress: goal > 0 ? Math.min(raised / goal * 100, 100) : 0,
        image: project.image_url || "https://images.unsplash.com/photo-1538300342682-cf57afb97285?auto=format&fit=crop&w=700&q=80",
      };
    })
    : [];

  return (
    <main>
      <SiteHeader />
      <section className="projectsSection">
        <div className="sectionHeading"><div><span className="eyebrow">COMMUNITY IMPACT</span><h2>Explore meaningful projects.</h2><p>Discover initiatives creating change and see how transparent funding can make a difference.</p></div></div>
        <div className="projectGrid">
          {result.error && <p role="alert" className="emptyProjectState">Projects could not be loaded right now.</p>}
          {!result.error && projects.length === 0 && <p className="emptyProjectState">No projects are currently open to the public.</p>}
          {projects.map((project) => (
            <article className="projectCard" key={project.id}>
              <div className="projectImage" style={{ backgroundImage: "url('" + project.image + "')" }}>
                <span className="projectCategory">{project.category}</span>
              </div>
              <div className="projectInfo">
                <h3>{project.title}</h3><p>{project.short_description}</p>
                <div className="projectFunding"><strong>{project.raisedSol} SOL verified</strong><span>of {project.goalSol} SOL goal</span></div>
                <div className="projectProgress"><div style={{ width: project.progress + "%" }} /></div>
                <Link href={"/projects/" + project.id} className="textLink">View project →</Link>
              </div>
            </article>
          ))}
        </div>
      </section>
      <footer className="footer"><div className="footerBottom"><span>© 2026 Verita. Built for meaningful impact.</span></div></footer>
    </main>
  );
}
