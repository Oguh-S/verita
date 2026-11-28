
"use client";

import Link from "next/link";
import { useState } from "react";

const projects = [
  {
    id: 1,
    title: "Clean Water for Every Community",
    category: "Community Development",
    image:
      "https://images.unsplash.com/photo-1538300342682-cf57afb97285?auto=format&fit=crop&w=700&q=80",
    creator: "Community Impact Initiative",
    goal: "5 SOL",
    status: "Fundraising",
    description:
      "Improving access to safe and reliable drinking water for underserved communities.",
    milestones: [
      "Community assessment and planning",
      "Water source development",
      "Installation and final delivery",
    ],
    findings: [
      {
        title: "Project clarity",
        description:
          "The proposal explains the community water-access problem and outlines a proposed solution.",
        status: "Positive",
        statusClass: "findingPositive",
      },
      {
        title: "Evidence and supporting information",
        description:
          "Independent documentation and supporting evidence require further verification.",
        status: "Needs review",
        statusClass: "findingWarning",
      },
      {
        title: "Budget and milestones",
        description:
          "The funding target and milestone allocations should be checked for consistency.",
        status: "Needs review",
        statusClass: "findingWarning",
      },
    ],
    recommendation:
      "The proposal presents a clear community objective. Supporting evidence and the relationship between the proposed budget and milestones require additional examination.",
  },
  {
    id: 2,
    title: "Creating Opportunities Through Education",
    category: "Education",
    image:
      "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=700&q=80",
    creator: "Future Leaders Foundation",
    goal: "3 SOL",
    status: "Under review",
    description:
      "Providing learning materials, educational resources and opportunities for underserved students.",
    milestones: [
      "Identify students and assess learning needs",
      "Purchase and distribute learning materials",
      "Evaluate educational impact",
    ],
    findings: [
      {
        title: "Project clarity",
        description:
          "The education objective is identifiable. More detail about the intended beneficiaries would strengthen the proposal.",
        status: "Needs review",
        statusClass: "findingWarning",
      },
      {
        title: "Evidence and supporting information",
        description:
          "School records, beneficiary information and supporting documents have not yet been independently verified.",
        status: "Pending",
        statusClass: "findingWarning",
      },
      {
        title: "Budget and milestones",
        description:
          "The proposed activities are identifiable, but detailed cost breakdowns require verification.",
        status: "Pending",
        statusClass: "findingWarning",
      },
    ],
    recommendation:
      "The proposal has a clear educational purpose. Reviewers should examine beneficiary information, supporting documents and the proposed distribution budget.",
  },
  {
    id: 3,
    title: "A Greener Future Starts Today",
    category: "Environment",
    image:
      "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=700&q=80",
    creator: "Green Future Initiative",
    goal: "4 SOL",
    status: "Under review",
    description:
      "Supporting environmental restoration through tree planting, community participation and sustainable practices.",
    milestones: [
      "Identify restoration locations",
      "Organise tree planting activities",
      "Monitor tree growth and environmental impact",
    ],
    findings: [
      {
        title: "Project clarity",
        description:
          "The environmental objective is clear. The proposed restoration locations need more detail.",
        status: "Positive",
        statusClass: "findingPositive",
      },
      {
        title: "Evidence and supporting information",
        description:
          "Location records, planting plans and supporting environmental information require verification.",
        status: "Pending",
        statusClass: "findingWarning",
      },
      {
        title: "Budget and milestones",
        description:
          "The relationship between the planting activities, monitoring plan and requested funds needs review.",
        status: "Pending",
        statusClass: "findingWarning",
      },
    ],
    recommendation:
      "The project has a defined environmental purpose. Reviewers should verify proposed locations, planting arrangements and the monitoring approach.",
  },
  {
    id: 4,
    title: "Community Health Outreach",
    category: "Healthcare",
    image:
      "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=700&q=80",
    creator: "Health Access Network",
    goal: "20 SOL",
    status: "Under review",
    description:
      "Improving access to basic healthcare services, health education and preventive care.",
    milestones: [
      "Identify healthcare needs in target communities",
      "Organise medical outreach and health education",
      "Evaluate outreach impact",
    ],
    findings: [
      {
        title: "Project clarity",
        description:
          "The healthcare objective is identifiable. The proposed services and target beneficiaries need further detail.",
        status: "Needs review",
        statusClass: "findingWarning",
      },
      {
        title: "Evidence and supporting information",
        description:
          "Medical partners, outreach arrangements and supporting documentation require verification.",
        status: "Pending",
        statusClass: "findingWarning",
      },
      {
        title: "Budget and milestones",
        description:
          "The requested funding should be examined against the proposed healthcare activities.",
        status: "Pending",
        statusClass: "findingWarning",
      },
    ],
    recommendation:
      "The project addresses an important community need. Reviewers should verify the proposed medical services, partnerships and budget.",
  },
  {
    id: 5,
    title: "Youth Skills Development",
    category: "Youth Development",
    image:
      "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=700&q=80",
    creator: "Next Generation Initiative",
    goal: "10 SOL",
    status: "Under review",
    description:
      "Equipping young people with practical digital and vocational skills for future employment.",
    milestones: [
      "Identify participants and training needs",
      "Deliver digital and vocational training",
      "Evaluate skills development outcomes",
    ],
    findings: [
      {
        title: "Project clarity",
        description:
          "The skills development objective is clear. Specific training areas and participant targets need clarification.",
        status: "Positive",
        statusClass: "findingPositive",
      },
      {
        title: "Evidence and supporting information",
        description:
          "Trainer qualifications, training arrangements and beneficiary records require verification.",
        status: "Pending",
        statusClass: "findingWarning",
      },
      {
        title: "Budget and milestones",
        description:
          "Training costs and the distribution of funds across activities require review.",
        status: "Pending",
        statusClass: "findingWarning",
      },
    ],
    recommendation:
      "The proposal has a practical youth development objective. Reviewers should examine the training plan, delivery arrangements and cost estimates.",
  },
  {
    id: 6,
    title: "Food Support for Vulnerable Families",
    category: "Food Security",
    image:
      "https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=700&q=80",
    creator: "Community Care Initiative",
    goal: "8 SOL",
    status: "Under review",
    description:
      "Providing essential food supplies and community support to vulnerable households.",
    milestones: [
      "Identify vulnerable households",
      "Purchase and distribute food supplies",
      "Assess distribution and community impact",
    ],
    findings: [
      {
        title: "Project clarity",
        description:
          "The food support objective is clear. Beneficiary selection criteria need further explanation.",
        status: "Positive",
        statusClass: "findingPositive",
      },
      {
        title: "Evidence and supporting information",
        description:
          "Beneficiary records, distribution plans and supplier information require verification.",
        status: "Pending",
        statusClass: "findingWarning",
      },
      {
        title: "Budget and milestones",
        description:
          "Food quantities, purchasing costs and distribution arrangements should be examined.",
        status: "Pending",
        statusClass: "findingWarning",
      },
    ],
    recommendation:
      "The project has a defined food security objective. Reviewers should verify beneficiary selection, procurement arrangements and the proposed distribution budget.",
  },
];

export default function AssessmentsPage() {
  const [selectedId, setSelectedId] = useState(1);

  const selectedProject =
    projects.find((project) => project.id === selectedId) ?? projects[0];

  const reviewHref =
    selectedProject.id === 1
      ? "/projects/1"
      : `/dashboard/reviews/${selectedProject.id}?from=assessments`;

  const reviewButtonLabel =
    selectedProject.id === 1
      ? "View public project"
      : "Open project review";

  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome">
        <div>
          <span className="dashboardEyebrow">
            INTELLIGENT PROJECT REVIEW
          </span>
          <h1>AI Assessments</h1>
          <p>
            Examine project proposals, review supporting evidence
            and identify areas that require human attention.
          </p>
        </div>
      </section>

      <section className="assessmentStats">
        <article className="assessmentStat assessmentStatLime">
          <span>Projects in directory</span>
          <strong>06</strong>
          <small>Across all project categories</small>
        </article>

        <article className="assessmentStat assessmentStatGold">
          <span>Awaiting human review</span>
          <strong>05</strong>
          <small>Projects under review</small>
        </article>

        <article className="assessmentStat assessmentStatNavy">
          <span>Live AI reports</span>
          <strong>00</strong>
          <small>AI integration pending</small>
        </article>
      </section>

      <section className="assessmentIntro">
        <div className="assessmentIntroIcon">✧</div>
        <div>
          <span>FIRECRAWL + AI</span>
          <h2>Evidence-informed project assessment</h2>
          <p>
            Verita is designed to examine submitted project documents
            and relevant public information, identify potential risks
            and generate explainable assessment reports. AI findings
            assist the review process; authorised human reviewers
            make the final decisions.
          </p>
        </div>
      </section>

      <section className="assessmentWorkspace">
        <div className="assessmentSectionHeading">
          <div>
            <span className="dashboardEyebrow">REVIEW WORKSPACE</span>
            <h2>Project assessment workspace</h2>
            <p>Select a project to inspect its assessment overview.</p>
          </div>

          <span className="assessmentDemoLabel">DEMO DATA</span>
        </div>

        <div className="assessmentProjectSelector">
          {projects.map((project) => (
            <button
              type="button"
              key={project.id}
              className={`assessmentProjectOption ${
                selectedId === project.id ? "assessmentProjectOptionActive" : ""
              }`}
              onClick={() => setSelectedId(project.id)}
            >
              <span>PROJECT #{String(project.id).padStart(3, "0")}</span>
              <strong>{project.title}</strong>
              <small>{project.category}</small>
            </button>
          ))}
        </div>

        <article className="assessmentProjectCard">
          <div
            className="assessmentProjectImage"
            style={{
              backgroundImage: `linear-gradient(0deg, rgba(20, 38, 28, 0.45), rgba(20, 38, 28, 0.05)), url("${selectedProject.image}")`,
            }}
          >
            <span>
              PROJECT #{String(selectedProject.id).padStart(3, "0")}
            </span>
          </div>

          <div className="assessmentProjectInfo">
            <span>{selectedProject.category.toUpperCase()}</span>
            <h3>{selectedProject.title}</h3>
            <p>{selectedProject.description}</p>

            <div className="assessmentProjectMeta">
              <div>
                <small>Project creator</small>
                <strong>{selectedProject.creator}</strong>
              </div>
              <div>
                <small>Funding target</small>
                <strong>{selectedProject.goal}</strong>
              </div>
              <div>
                <small>Project status</small>
                <strong>{selectedProject.status}</strong>
              </div>
            </div>
          </div>
        </article>

        <div className="assessmentFindingsHeading">
          <h3>Assessment findings</h3>
          <span>3 REVIEW AREAS</span>
        </div>

        <div className="assessmentFindings">
          {selectedProject.findings.map((finding, index) => (
            <article className="assessmentFinding" key={finding.title}>
              <span className="assessmentFindingNumber">
                {String(index + 1).padStart(2, "0")}
              </span>

              <div className="assessmentFindingContent">
                <h4>{finding.title}</h4>
                <p>{finding.description}</p>
              </div>

              <span
                className={`assessmentFindingStatus ${finding.statusClass}`}
              >
                {finding.status}
              </span>
            </article>
          ))}
        </div>

        <div className="assessmentFindingsHeading">
          <h3>Milestone assessment</h3>
          <span>{selectedProject.milestones.length} MILESTONES</span>
        </div>

        <div className="assessmentFindings">
          {selectedProject.milestones.map((milestone, index) => (
            <article className="assessmentFinding" key={milestone}>
              <span className="assessmentFindingNumber">
                {String(index + 1).padStart(2, "0")}
              </span>

              <div className="assessmentFindingContent">
                <h4>{milestone}</h4>
                <p>
                  Milestone details are available for human verification.
                  Funding allocation and supporting evidence require review.
                </p>
              </div>

              <span className="assessmentFindingStatus findingWarning">
                Pending
              </span>
            </article>
          ))}
        </div>

        <div className="assessmentRecommendation">
          <span>DEMONSTRATION RECOMMENDATION</span>
          <h3>Further human review recommended</h3>
          <p>{selectedProject.recommendation}</p>
          <small>
            Demonstration content only. No live AI analysis has been
            performed and these findings are not verified facts.
          </small>
        </div>

        <div className="assessmentReviewAction">
          <div>
            <span className="dashboardEyebrow">HUMAN REVIEW</span>
            <h3>Ready to examine this submission?</h3>
            <p>
              {selectedProject.id === 1
                ? "This project is already fundraising. Open its public project page to inspect its details."
                : "Open the project's review page to inspect the submission and make an independent decision."}
            </p>
          </div>

          <Link href={reviewHref}>{reviewButtonLabel}</Link>
        </div>
      </section>

      <section className="assessmentHumanReview">
        <div>
          <span className="dashboardEyebrow">HUMAN ACCOUNTABILITY</span>
          <h2>AI assists. People decide.</h2>
          <p>
            Assessment findings are advisory. Authorised reviewers
            independently examine proposals, verify supporting
            information and make the final project review decision.
          </p>
        </div>

        <div className="humanReviewSteps">
          <div>
            <span>01</span>
            <strong>AI analysis</strong>
          </div>
          <div>
            <span>02</span>
            <strong>Evidence verification</strong>
          </div>
          <div>
            <span>03</span>
            <strong>Human decision</strong>
          </div>
        </div>
      </section>

      <footer className="dashboardFooter">
        <span>© 2026 Verita. Funding with purpose.</span>
        <Link href="/about">About Verita</Link>
      </footer>
    </div>
  );
}
