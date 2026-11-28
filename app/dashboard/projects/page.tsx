
import Link from "next/link";

const myProjects = [
  {
    id: 1,
    title: "Clean Water for Every Community",
    category: "Community Development",
    description:
      "Improving access to safe and reliable drinking water for underserved communities.",
    raised: "0.01 SOL",
    goal: "5 SOL",
    progress: 0.2,
    status: "Fundraising",
    statusClass: "projectStatusActive",
    image:
      "https://images.unsplash.com/photo-1538300342682-cf57afb97285?auto=format&fit=crop&w=700&q=80",
  },
];

export default function MyProjectsPage() {
  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome">
        <div>
          <span className="dashboardEyebrow">YOUR INITIATIVES</span>
          <h1>My Projects</h1>
          <p>
            Manage your initiatives and keep track of their funding
            progress.
          </p>
        </div>

        <Link
          href="/dashboard/projects/new"
          className="dashboardPrimaryButton"
        >
          + Submit a project
        </Link>
      </section>

      <section className="myProjectSummary">
        <div>
          <span>Total projects</span>
          <strong>01</strong>
        </div>

        <div>
          <span>Currently fundraising</span>
          <strong>01</strong>
        </div>

        <div>
          <span>Total funds raised</span>
          <strong>0.01 SOL</strong>
        </div>
      </section>

      <section className="myProjectsSection">
        <div className="myProjectsHeading">
          <div>
            <h2>Your initiatives</h2>
            <p>Projects you've created and submitted to Verita.</p>
          </div>

          <span className="projectCount">01 PROJECT</span>
        </div>

        <div className="myProjectList">
          {myProjects.map((project) => (
            <article className="myProjectCard" key={project.id}>
              <div
                className="myProjectImage"
                style={{ backgroundImage: `url(${project.image})` }}
              />

              <div className="myProjectDetails">
                <div className="myProjectTop">
                  <span className="myProjectCategory">
                    {project.category}
                  </span>

                  <span
                    className={`myProjectStatus ${project.statusClass}`}
                  >
                    <span />
                    {project.status}
                  </span>
                </div>

                <h3>{project.title}</h3>

                <p>{project.description}</p>

                <div className="myProjectProgress">
                  <div className="myProjectProgressLabels">
                    <strong>{project.raised} raised</strong>
                    <span>Goal: {project.goal}</span>
                  </div>

                  <div className="myProjectProgressBar">
                    <span style={{ width: `${project.progress}%` }} />
                  </div>

                  <small>{project.progress}% of funding goal</small>
                </div>

                <div className="myProjectActions">
                  <Link href={`/projects/${project.id}`}>
                    View project details →
                  </Link>

                  <span>Project #{project.id}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer className="dashboardFooter">
        <span>© 2026 Verita. Funding with purpose.</span>
        <Link href="/about">About Verita</Link>
      </footer>
    </div>
  );
}
