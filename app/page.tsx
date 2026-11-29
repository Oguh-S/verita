import SiteHeader from "@/components/site-header";
import BrandLockup from "@/components/brand-lockup";
import { getTrustedSupabaseServerClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export default async function Home() {
  const supabase = getTrustedSupabaseServerClient();
  const result = supabase
    ? await supabase.from("projects")
      .select("id,title,category,short_description,image_url,funding_goal_lamports,contributions(amount_lamports,verified_at)")
      .in("status", ["approved", "funding", "funded", "completed"])
      .order("created_at", { ascending: false })
      .limit(3)
    : { data: null, error: null };
  const featured = !result.error && result.data
    ? result.data.map((project) => {
      const raised = (project.contributions || [])
        .filter((item) => item.verified_at)
        .reduce((total, item) => total + Number(item.amount_lamports), 0);
      return {
        ...project,
        raisedSol: (raised / 1_000_000_000).toLocaleString(),
        goalSol: (Number(project.funding_goal_lamports) / 1_000_000_000).toLocaleString(),
        image: project.image_url || "https://images.unsplash.com/photo-1538300342682-cf57afb97285?auto=format&fit=crop&w=900&q=85",
      };
    })
    : [];

  return (
    <main>
      <SiteHeader />
      <section className="hero">
        <div className="heroOverlay" />
        <div className="heroContent">
          <span className="eyebrow lightEyebrow">FUNDING IDEAS. BUILDING TOMORROW.</span>
          <h1>Small contributions.<br /><span>Lasting impact.</span></h1>
          <p>Discover meaningful community projects, support real change and follow how every contribution makes a difference.</p>
          <div className="heroActions">
            <a href="/projects" className="limeButton">Explore projects ↗</a>
            <a href="/register" className="heroLink">Start a project →</a>
          </div>
        </div>
        <div className="heroBottom">
          <span>TRANSPARENCY IN EVERY CONTRIBUTION</span>
          <span className="solanaBrand">POWERED BY SOLANA
            <svg width="25" height="22" viewBox="0 0 25 22" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Solana logo" role="img">
              <path d="M4 0H25L21 5H0L4 0Z" fill="#9945FF" />
              <path d="M4 8.5H25L21 13.5H0L4 8.5Z" fill="#14F195" />
              <path d="M4 17H25L21 22H0L4 17Z" fill="#9945FF" />
            </svg>
          </span>
        </div>
      </section>

      <section className="projectsSection" id="projects">
        <div className="sectionHeading">
          <div><span className="eyebrow darkEyebrow">PURPOSE IN ACTION</span><h2>Good ideas. <span>Real impact.</span></h2></div>
          <a href="/projects" className="textLink">Explore all projects ↗</a>
        </div>
        <div className="projectGrid">
          {result.error && <p role="alert" className="emptyProjectState">Projects could not be loaded right now.</p>}
          {!result.error && featured.length === 0 && <p className="emptyProjectState">There are no public projects to show right now.</p>}
          {featured.map((project) => (
            <article className="projectCard" key={project.id}>
              <div className="projectImage" style={{ backgroundImage: "url('" + project.image + "')" }}>
                <span className="projectCategory">{project.category}</span>
              </div>
              <div className="projectInfo">
                <h3>{project.title}</h3>
                <p>{project.short_description}</p>
                <div className="projectFunding"><strong>{project.raisedSol} SOL</strong><span>of {project.goalSol} SOL goal</span></div>
                <a href={"/projects/" + project.id} className="projectLink">View project <span>↗</span></a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="homeCTA">
        <div><span className="eyebrow darkEyebrow">BE PART OF THE CHANGE</span><h2>Someone's good idea could change an entire community.</h2><p>Support meaningful initiatives or bring your own idea to a community ready to make a difference.</p></div>
        <a href="/register" className="limeButton">Get involved ↗</a>
      </section>

      <footer className="footer">
        <div className="footerMain">
          <div><BrandLockup className="logo footerLogo" /><p>Funding good ideas.<br />Making impact visible.</p></div>
          <div className="footerLinks">
            <div><span>EXPLORE</span><a href="/projects">Projects</a><a href="/how-it-works">How it works</a><a href="/about">About Verita</a></div>
            <div><span>GET INVOLVED</span><a href="/register">Start a project</a><a href="/projects">Contribute</a><a href="/reviewer/login">Reviewer access</a></div>
            <div><span>CONNECT</span><a href="mailto:hello@verita.org">Contact us</a></div>
          </div>
        </div>
        <div className="footerBottom"><span>© 2026 Verita. Built for meaningful impact.</span><span>TRANSPARENCY IS THE FOUNDATION.</span></div>
      </footer>
    </main>
  );
}
