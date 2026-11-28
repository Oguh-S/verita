"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useSearchParams } from "next/navigation";

const projects = {
  "2": {
    id: 2,
    title: "Creating Opportunities Through Education",
    category: "Education",
    creator: "Future Leaders Foundation",
    submitted: "November 27, 2026",
    location: "Underserved communities",
    goal: "3 SOL",
    description:
      "Every child deserves access to quality education. This initiative aims to support underserved students with learning materials, educational resources and better learning opportunities.",
    problem:
      "Many underserved children lack access to quality learning materials and educational resources, limiting their opportunities to learn and develop.",
    solution:
      "The project aims to identify students in need, provide essential learning materials and evaluate improvements in their educational opportunities.",
    milestones: [
      "Identify students and assess learning needs",
      "Purchase and distribute learning materials",
      "Evaluate educational impact",
    ],
  },
  "3": {
    id: 3,
    title: "A Greener Future Starts Today",
    category: "Environment",
    creator: "Green Future Initiative",
    submitted: "November 27, 2026",
    location: "Community restoration areas",
    goal: "4 SOL",
    description:
      "A healthier planet begins with action. This initiative aims to encourage environmental restoration through tree planting, community participation and sustainable practices.",
    problem:
      "Environmental degradation and the loss of green spaces threaten biodiversity and the wellbeing of local communities.",
    solution:
      "The project aims to organise tree planting activities, engage local communities and monitor environmental restoration efforts.",
    milestones: [
      "Identify restoration locations",
      "Organise tree planting activities",
      "Monitor tree growth and environmental impact",
    ],
  },
  "4": {
    id: 4,
    title: "Community Health Outreach",
    category: "Healthcare",
    creator: "Health Access Network",
    submitted: "November 27, 2026",
    location: "Underserved communities",
    goal: "20 SOL",
    description:
      "Expanding access to basic healthcare services, health education and preventive care in underserved communities.",
    problem:
      "Limited access to basic healthcare and preventive information can expose underserved communities to avoidable health risks.",
    solution:
      "The project aims to identify healthcare needs, organise medical outreach activities and provide health education.",
    milestones: [
      "Identify healthcare needs in target communities",
      "Organise medical outreach and health education",
      "Evaluate outreach impact",
    ],
  },
  "5": {
    id: 5,
    title: "Youth Skills Development",
    category: "Youth Development",
    creator: "Next Generation Initiative",
    submitted: "November 27, 2026",
    location: "Youth communities",
    goal: "10 SOL",
    description:
      "Equipping young people with practical digital and vocational skills for future employment.",
    problem:
      "Many young people lack access to practical digital and vocational training that could improve their employment opportunities.",
    solution:
      "The project aims to identify participants, deliver practical training and evaluate their skills development outcomes.",
    milestones: [
      "Identify participants and training needs",
      "Deliver digital and vocational training",
      "Evaluate skills development outcomes",
    ],
  },
  "6": {
    id: 6,
    title: "Food Support for Vulnerable Families",
    category: "Food Security",
    creator: "Community Care Initiative",
    submitted: "November 27, 2026",
    location: "Vulnerable households",
    goal: "8 SOL",
    description:
      "Helping vulnerable households access essential food supplies and community support.",
    problem:
      "Vulnerable households may struggle to access reliable food supplies, affecting family wellbeing and nutrition.",
    solution:
      "The project aims to identify households in need, distribute essential food supplies and assess the impact of the support.",
    milestones: [
      "Identify vulnerable households",
      "Purchase and distribute food supplies",
      "Assess distribution and community impact",
    ],
  },
};

type ReviewDecision =
  | "Approve project"
  | "Request changes"
  | "Reject project"
  | "";

export default function IndividualReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const searchParams = useSearchParams();

const fromAssessments = searchParams.get("from") === "assessments";

const backHref = fromAssessments
  ? "/dashboard/assessments"
  : "/dashboard/reviews";

const backLabel = fromAssessments
  ? "← Back to AI assessments"
  : "← Back to project submissions";
  const project = projects[id as keyof typeof projects];

  const [decision, setDecision] = useState<ReviewDecision>("");
  const [reviewNote, setReviewNote] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleDecision = (selectedDecision: ReviewDecision) => {
    setDecision(selectedDecision);
    setSubmitted(false);
  };

  const handleSubmit = () => {
    if (!decision) return;
    setSubmitted(true);
  };

  if (!project) {
    return (
      <div className="dashboardContent">
        <h1>Review not found</h1>
        <Link href={backHref}>{backLabel}</Link>
      </div>
    );
  }

  const findings = [
    {
      title: "Project clarity",
      status: "Positive",
      statusClass: "detailFindingPositive",
      description:
        "The proposal describes its intended impact and identifies the problem it aims to address.",
    },
    {
      title: "Evidence and supporting information",
      status: "Needs review",
      statusClass: "detailFindingWarning",
      description:
        "Supporting documentation and independent evidence should be examined before a final decision.",
    },
    {
      title: "Budget and milestones",
      status: "Needs review",
      statusClass: "detailFindingWarning",
      description:
        "The proposed milestones and financial allocations require further human verification.",
    },
  ];

  return (
    <div className="dashboardContent">
      <div className="individualReviewBack">
       <Link href={backHref}>{backLabel}</Link>
      </div>

      <section className="individualReviewHero">
        <div>
          <p className="eyebrow">PROJECT REVIEW · #{project.id}</p>
          <h1>{project.title}</h1>
          <p>{project.description}</p>

          <div className="individualReviewTags">
            <span>{project.category}</span>
            <span>Awaiting human review</span>
          </div>
        </div>
      </section>

      <div className="individualReviewGrid">
        <div className="individualReviewMain">
          <section className="individualReviewCard">
            <div className="individualReviewHeading">
              <h2>Project information</h2>
              <span>SUBMISSION DETAILS</span>
            </div>

            <div className="individualReviewFields">
              <div>
                <span>Project creator</span>
                <strong>{project.creator}</strong>
              </div>

              <div>
                <span>Category</span>
                <strong>{project.category}</strong>
              </div>

              <div>
                <span>Submission date</span>
                <strong>{project.submitted}</strong>
              </div>

              <div>
                <span>Project location</span>
                <strong>{project.location}</strong>
              </div>

              <div>
                <span>Funding goal</span>
                <strong>{project.goal}</strong>
              </div>
            </div>
          </section>

          <section className="individualReviewCard">
            <div className="individualReviewHeading">
              <h2>Problem statement</h2>
            </div>

            <p className="individualReviewText">{project.problem}</p>

            <div className="individualReviewSubheading">
              <h3>Proposed solution</h3>
            </div>

            <p className="individualReviewText">{project.solution}</p>
          </section>

          <section className="individualReviewCard">
            <div className="individualReviewHeading">
              <h2>Project milestones</h2>
              <span>3 MILESTONES</span>
            </div>

            <div className="detailMilestoneList">
              {project.milestones.map((milestone, index) => (
                <article className="detailMilestone" key={index}>
                  <div className="detailMilestoneNumber">
                    0{index + 1}
                  </div>

                  <div className="detailMilestoneInfo">
                    <h3>{milestone}</h3>
                    <span>Allocation to be determined</span>
                  </div>

                  <span className="detailMilestoneStatus detailMilestoneUpcoming">
                    Upcoming
                  </span>
                </article>
              ))}
            </div>
          </section>
        </div>

        <aside className="individualReviewAside">
          <section className="individualReviewCard">
            <div className="individualReviewHeading">
              <h2>AI assessment</h2>
              <span>DEMO REPORT</span>
            </div>

            <p className="detailAIIntro">
              The following findings are illustrative assessment data,
              not results from a live AI analysis.
            </p>

            <div className="detailFindingList">
              {findings.map((finding, index) => (
                <article className="detailFinding" key={finding.title}>
                  <div className="detailFindingTop">
                    <span>0{index + 1}</span>
                    <strong className={finding.statusClass}>
                      {finding.status}
                    </strong>
                  </div>

                  <h3>{finding.title}</h3>
                  <p>{finding.description}</p>
                </article>
              ))}
            </div>

            <div className="detailAIRecommendation">
              <span>AI recommendation</span>
              <strong>Further human review recommended</strong>
            </div>
          </section>

          <section className="individualReviewCard detailEvidenceCard">
            <div className="individualReviewHeading">
              <h2>Supporting evidence</h2>
            </div>

            <p>
              Evidence documents have not yet been connected to this
              demonstration project.
            </p>

            <span className="detailEvidenceStatus">
              Evidence verification pending
            </span>
          </section>
        </aside>
      </div>

      <section className="individualReviewDecision">
        <div className="individualReviewHeading">
          <h2>Human review decision</h2>
          <span>REVIEWER ACTION</span>
        </div>

        <p className="decisionDescription">
          After examining the project details and assessment findings,
          select your decision and provide comments where necessary.
        </p>

        <div className="decisionOptions">
          <button
            type="button"
            className={`decisionOption decisionApprove ${
              decision === "Approve project" ? "selectedDecision" : ""
            }`}
            onClick={() => handleDecision("Approve project")}
          >
            <span>✓</span>
            <strong>Approve project</strong>
            <small>Recommend the project for approval.</small>
          </button>

          <button
            type="button"
            className={`decisionOption decisionRequest ${
              decision === "Request changes" ? "selectedDecision" : ""
            }`}
            onClick={() => handleDecision("Request changes")}
          >
            <span>↻</span>
            <strong>Request changes</strong>
            <small>Ask the creator for more information.</small>
          </button>

          <button
            type="button"
            className={`decisionOption decisionReject ${
              decision === "Reject project" ? "selectedDecision" : ""
            }`}
            onClick={() => handleDecision("Reject project")}
          >
            <span>×</span>
            <strong>Reject project</strong>
            <small>Recommend that the submission be rejected.</small>
          </button>
        </div>

        <div className="decisionComment">
          <label htmlFor="reviewNote">Reviewer comments</label>

          <textarea
            id="reviewNote"
            value={reviewNote}
            onChange={(event) => {
              setReviewNote(event.target.value);
              setSubmitted(false);
            }}
            placeholder="Explain your decision or specify any additional information required..."
            rows={5}
          />
        </div>

        <div className="decisionActions">
          <span>
            {decision
              ? `Selected: ${decision}`
              : "Please select a review decision."}
          </span>

          <button
            type="button"
            className="decisionSubmit"
            disabled={!decision}
            onClick={handleSubmit}
          >
            Preview decision
          </button>
        </div>

        {submitted && (
          <div className="decisionPreview">
            <strong>Decision preview generated</strong>

            <p>
              Selected decision: <b>{decision}</b>
            </p>

            <p>
              Reviewer comments:{" "}
              {reviewNote.trim() || "No comments provided."}
            </p>

            <small>
              Demonstration only. This decision has not been saved,
              submitted to an administrator, or recorded on Solana.
            </small>
          </div>
        )}
      </section>

      <section className="individualReviewNotice">
        <div>
          <span>REVIEWER RESPONSIBILITY</span>

          <h2>
            AI informs your review. Your judgement determines the outcome.
          </h2>
        </div>

        <p>
          Examine the proposal and supporting evidence independently.
          This demonstration page does not submit or record an approval
          decision.
        </p>
      </section>

      <footer className="dashboardFooter">
        © 2026 Verita. Building trust through transparency.
      </footer>
    </div>
  );
}
