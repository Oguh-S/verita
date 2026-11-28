import { notFound } from "next/navigation";
import { getTrustedSupabaseServerClient } from "@/lib/supabase-server";
import ContributeForm from "./contribute-form";

type LiveProject = {
  id: string;
  title: string;
  category: string;
  short_description: string;
  description: string;
  location: string;
  image_url: string | null;
  funding_goal_lamports: number;
  recipient_wallet: string;
  status: string;
  on_chain_address: string | null;
  milestones: Array<{ sequence: number; title: string; amount_lamports: number; status: string; release_signature: string | null }>;
  contributions: Array<{ amount_lamports: number; verified_at: string | null }>;
};

async function getLiveProject(id: string) {
  const supabase = getTrustedSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.from("projects")
    .select("id,title,category,short_description,description,location,image_url,funding_goal_lamports,recipient_wallet,status,on_chain_address,milestones(sequence,title,amount_lamports,status,release_signature),contributions(amount_lamports,verified_at)")
    .eq("id", id)
    .in("status", ["approved", "funding", "funded", "completed"])
    .maybeSingle();
  if (!data) return null;

  const project = data as unknown as LiveProject;
  return {
    id: project.id,
    title: project.title,
    category: project.category,
    status: project.status.replaceAll("_", " "),
    description: project.description,
    goal: Number(project.funding_goal_lamports) / 1_000_000_000,
    raised: project.contributions.filter((item) => item.verified_at).reduce((total, item) => total + Number(item.amount_lamports), 0) / 1_000_000_000,
    released: 0,
    escrowBalance: 0,
    recipient: project.recipient_wallet,
    image: project.image_url || "https://images.unsplash.com/photo-1538300342682-cf57afb97285",
    whyMatters: project.short_description,
    milestones: [...project.milestones].sort((a, b) => a.sequence - b.sequence).map((milestone) => ({
      id: milestone.sequence,
      title: milestone.title,
      amount: `${(Number(milestone.amount_lamports) / 1_000_000_000).toLocaleString()} SOL`,
      status: milestone.status.replaceAll("_", " "),
      releaseSignature: milestone.release_signature,
    })),
    onChainAddress: project.on_chain_address,
    isFundraising: project.status === "funding",
  };
}

const projects = {
  "1": {
    title: "Clean Water for Every Community",
    category: "Community Development",
    status: "Fundraising",
    description:
      "We believe access to clean and safe drinking water should never be a privilege. This initiative aims to improve access to reliable water sources for underserved communities.",
    goal: 5,
    raised: 0.01,
    released: 0.01,
    escrowBalance: 0,
    recipient: "BGh6dJZVNRqMw1nR3iV8VDJpaaqSHeikRT1Lc2n8Fdzk",
    image:
      "https://images.unsplash.com/photo-1538300342682-cf57afb97285",
    whyMatters:
      "Access to clean water supports healthier families, stronger communities and better opportunities for children and adults alike.",
    milestones: [
      {
        id: 1,
        title: "Community assessment and planning",
        amount: "0.01 SOL",
        status: "Released",
      },
      {
        id: 2,
        title: "Water source development",
        amount: "Pending allocation",
        status: "Upcoming",
      },
      {
        id: 3,
        title: "Installation and final delivery",
        amount: "Pending allocation",
        status: "Upcoming",
      },
    ],
  },

  "2": {
    title: "Creating Opportunities Through Education",
    category: "Education",
    status: "Demo project",
    description:
      "Every child deserves access to quality education. This initiative aims to support underserved students with learning materials, educational resources and better learning opportunities.",
    goal: 3,
    raised: 0,
    released: 0,
    escrowBalance: 0,
    recipient: "Not registered on-chain yet",
    image:
      "https://images.unsplash.com/photo-1509062522246-3755977927d7",
    whyMatters:
      "Education creates opportunities, reduces inequality and gives young people the tools they need to build a better future.",
    milestones: [
      {
        id: 1,
        title: "Identify students and assess learning needs",
        amount: "To be determined",
        status: "Upcoming",
      },
      {
        id: 2,
        title: "Purchase and distribute learning materials",
        amount: "To be determined",
        status: "Upcoming",
      },
      {
        id: 3,
        title: "Evaluate educational impact",
        amount: "To be determined",
        status: "Upcoming",
      },
    ],
  },

  "3": {
    title: "A Greener Future Starts Today",
    category: "Environment",
    status: "Demo project",
    description:
      "A healthier planet begins with action. This initiative aims to encourage environmental restoration through tree planting, community participation and sustainable practices.",
    goal: 4,
    raised: 0,
    released: 0,
    escrowBalance: 0,
    recipient: "Not registered on-chain yet",
    image:
      "https://images.unsplash.com/photo-1441974231531-c6227db76b6e",
    whyMatters:
      "Environmental restoration helps protect biodiversity, improve air quality and create healthier surroundings for future generations.",
    milestones: [
      {
        id: 1,
        title: "Identify restoration locations",
        amount: "To be determined",
        status: "Upcoming",
      },
      {
        id: 2,
        title: "Organise tree planting activities",
        amount: "To be determined",
        status: "Upcoming",
      },
      {
        id: 3,
        title: "Monitor tree growth and environmental impact",
        amount: "To be determined",
        status: "Upcoming",
      },
    ],
  },

  "4": {
    title: "Community Health Outreach",
    category: "Healthcare",
    status: "Demo project",
    description:
      "Expanding access to basic healthcare services, health education and preventive care in underserved communities.",
    goal: 20,
    raised: 0,
    released: 0,
    escrowBalance: 0,
    recipient: "Not registered on-chain yet",
    image:
      "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d",
    whyMatters:
      "Accessible healthcare helps prevent illness, improves quality of life and supports healthier communities.",
    milestones: [
      {
        id: 1,
        title: "Identify healthcare needs in target communities",
        amount: "To be determined",
        status: "Upcoming",
      },
      {
        id: 2,
        title: "Organise medical outreach and health education",
        amount: "To be determined",
        status: "Upcoming",
      },
      {
        id: 3,
        title: "Evaluate outreach impact",
        amount: "To be determined",
        status: "Upcoming",
      },
    ],
  },

  "5": {
    title: "Youth Skills Development",
    category: "Youth Development",
    status: "Demo project",
    description:
      "Equipping young people with practical digital and vocational skills for future employment.",
    goal: 10,
    raised: 0,
    released: 0,
    escrowBalance: 0,
    recipient: "Not registered on-chain yet",
    image:
      "https://images.unsplash.com/photo-1523240795612-9a054b0db644",
    whyMatters:
      "Practical skills create employment opportunities, encourage innovation and help young people become economically independent.",
    milestones: [
      {
        id: 1,
        title: "Identify participants and training needs",
        amount: "To be determined",
        status: "Upcoming",
      },
      {
        id: 2,
        title: "Deliver digital and vocational training",
        amount: "To be determined",
        status: "Upcoming",
      },
      {
        id: 3,
        title: "Evaluate skills development outcomes",
        amount: "To be determined",
        status: "Upcoming",
      },
    ],
  },

  "6": {
    title: "Food Support for Vulnerable Families",
    category: "Food Security",
    status: "Demo project",
    description:
      "Helping vulnerable households access essential food supplies and community support.",
    goal: 8,
    raised: 0,
    released: 0,
    escrowBalance: 0,
    recipient: "Not registered on-chain yet",
    image:
      "https://images.unsplash.com/photo-1488459716781-31db52582fe9",
    whyMatters:
      "Reliable access to food supports family wellbeing, improves nutrition and strengthens community resilience.",
    milestones: [
      {
        id: 1,
        title: "Identify vulnerable households",
        amount: "To be determined",
        status: "Upcoming",
      },
      {
        id: 2,
        title: "Purchase and distribute food supplies",
        amount: "To be determined",
        status: "Upcoming",
      },
      {
        id: 3,
        title: "Assess distribution and community impact",
        amount: "To be determined",
        status: "Upcoming",
      },
    ],
  },
};

export default async function ProjectDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = projects[id as keyof typeof projects] || await getLiveProject(id);

  if (!project) {
    notFound();
  }

  const isLiveProject = "onChainAddress" in project;
  const onChainAddress = "onChainAddress" in project && typeof project.onChainAddress === "string"
    ? project.onChainAddress
    : null;
  const liveProjectId = "id" in project && typeof project.id === "string" ? project.id : null;

  const progress = Math.min(
    (project.raised / project.goal) * 100,
    100
  );

  return (
    <main>
      <nav className="navbar">
        <a href="/" className="logo">
          verita<span>.</span>
        </a>

        <div className="navLinks">
          <a href="/about">About</a>
          <a href="/projects">Explore projects</a>
          <a href="/how-it-works">How it works</a>
        </div>

        <div className="navActions">
          <a href="/login" className="loginButton">
            Log in
          </a>
          <a href="/register" className="navButton">
            Get involved ↗
          </a>
        </div>
      </nav>

      {/* PROJECT HERO */}
      <section className="projectDetailHero">
        <a href="/projects" className="backLink">
          ← Back to projects
        </a>

        <span className="eyebrow darkEyebrow">
          {project.category}
        </span>

        <h1>{project.title}</h1>

        <p>{project.description}</p>

        <div className="detailHeroMeta">
          <span className="detailStatus">
            <span className="statusDot" />
            {project.status}
          </span>

          <span>Powered by Solana</span>
        </div>
      </section>

      {/* PROJECT CONTENT */}
      <section className="projectDetailContent">
        <div className="projectDetailMain">
          <div
            className="detailImage"
            style={{
              backgroundImage: `url("${project.image}")`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />

          <div className="detailSection">
            <span className="eyebrow darkEyebrow">
              THE INITIATIVE
            </span>

            <h2>Why this project matters</h2>

            <p>{project.whyMatters}</p>

            <p>
              Through transparent funding and milestone-based
              releases, Verita helps contributors follow how
              community projects use the support they receive.
            </p>
          </div>

          <div className="detailSection">
            <span className="eyebrow darkEyebrow">
              PROJECT ROADMAP
            </span>

            <h2>Milestones</h2>

            <div className="milestoneList">
              {project.milestones.map((milestone) => (
                <div className="milestoneItem" key={milestone.id}>
                  <div className="milestoneNumber">
                    0{milestone.id}
                  </div>

                  <div className="milestoneInfo">
                    <h3>{milestone.title}</h3>
                    <span>{milestone.amount}</span>
                  </div>

                  <span
                    className={
                      milestone.status === "Released"
                        ? "milestoneStatus released"
                        : "milestoneStatus upcoming"
                    }
                  >
                    {milestone.status}
                  </span>
                  {milestone.status.toLowerCase() === "released" && "releaseSignature" in milestone && milestone.releaseSignature ? <a href={`https://explorer.solana.com/tx/${milestone.releaseSignature}?cluster=devnet`} target="_blank" rel="noreferrer">Verify release ↗</a> : null}
                </div>
              ))}
            </div>
          </div>

          {/* TRANSPARENCY SECTION */}
          <div className="detailTransparency">
            <div className="transparencyIcon">✓</div>

            <div>
              <h3>Accountability comes first.</h3>
              <p>
                Project contributions and approved milestone
                releases are designed to be verifiable on Solana.
                Review the project's progress as it develops.
              </p>
            </div>
          </div>
        </div>

        {/* FUNDING CARD */}
        <aside className="fundingCard">
          <span className="eyebrow fundingEyebrow">
            PROJECT FUNDING
          </span>

          <h2>{isLiveProject ? "Escrow sync pending" : <>{project.raised} <span>SOL</span></>}</h2>

          <p className="fundingSubtitle">
            {isLiveProject ? `Funding goal: ${project.goal} SOL` : `Total contributed of ${project.goal} SOL goal`}
          </p>

          {!isLiveProject && <div className="projectProgress"><div style={{ width: `${progress}%` }} /></div>}

          {!isLiveProject && <div className="fundingStats"><span>Funding progress</span><strong>{progress.toFixed(1)}%</strong></div>}

          <span className="fundingStatus">
            {project.status}
          </span>

          {/* FUNDING BREAKDOWN */}
          <div className="fundingNote">
            <strong>{isLiveProject ? "On-chain totals" : "Funding breakdown"}</strong>
            {isLiveProject ? (
              <p>Live escrow totals are not synchronized to the project record yet. Use the Solana Explorer to verify confirmed transactions.</p>
            ) : (
              <>
                <p>Total contributed: {project.raised} SOL</p>
                <p>Funds released: {project.released} SOL</p>
                <p>Current escrow balance: {project.escrowBalance} SOL</p>
              </>
            )}
          </div>

          {/* SOLANA CONTRIBUTION */}
          <div className="qrContribution">
            <div className="qrHeading">
              <div>
                <span className="eyebrow qrEyebrow">
                  SUPPORT THIS PROJECT
                </span>

                <h3>Contribute with Phantom</h3>
              </div>
            </div>
            {onChainAddress && liveProjectId && "isFundraising" in project && project.isFundraising ? (
              <ContributeForm projectId={liveProjectId} projectAddress={onChainAddress} />
            ) : (
              <p className="qrDescription">
                Contributions activate after reviewer approval and Solana escrow initialization.
              </p>
            )}
          </div>

          <div className="fundingNote">
            <strong>How your contribution is protected</strong>

            <p>
              Contributions will go through Verita's Solana
              escrow program. Funds are released according
              to approved project milestones.
            </p>
          </div>

          <div className="recipientInfo">
            <span>REGISTERED RECIPIENT</span>
            <small>{project.recipient}</small>
          </div>

          <div className="transparencyNote">
            <strong>Built for transparency.</strong>

            <p>
              Contributions, milestone approvals and fund
              releases can be verified on the Solana blockchain.
            </p>
          </div>
        </aside>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footerMain">
          <div>
            <a href="/" className="logo footerLogo">
              verita<span>.</span>
            </a>

            <p>
              Funding good ideas.
              <br />
              Making impact visible.
            </p>
          </div>
        </div>

        <div className="footerBottom">
          <span>
            © 2026 Verita. Built for meaningful impact.
          </span>
        </div>
      </footer>
    </main>
  );
}
