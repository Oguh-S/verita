"use client";

import Link from "next/link";
import { useState } from "react";

const milestone = {
  id: 1,
  project: "Clean Water for Every Community",
  title: "Community assessment and planning",
  description:
    "Initial community assessment, project planning and identification of suitable water sources.",
  amount: "0.01 SOL",
  recipient: "BGh6dJZVNRqMw1nR3iV8VDJpaaqSHeikRT1Lc2n8Fdzk",
};

const reviewers = [
  {
    id: 1,
    name: "Reviewer 01",
    status: "Approved",
    wallet: "6JNJAPJ...jxRA",
  },
  {
    id: 2,
    name: "Reviewer 02",
    status: "Approved",
    wallet: "AWiB3Qo...ctHB",
  },
  {
    id: 3,
    name: "Reviewer 03",
    status: "Awaiting decision",
    wallet: "3SMLVHh...biDm",
  },
];

export default function MilestoneReviewPage() {
  const [decision, setDecision] = useState("");
  const [comments, setComments] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = () => {
    if (!decision) return;
    setSubmitted(true);
  };

  return (
    <div className="dashboardContent">
      <div className="individualReviewBack">
        <Link href="/dashboard/milestones">
          ← Back to milestones
        </Link>
      </div>

      <section className="milestoneReviewHero">
        <div>
          <p className="eyebrow">MILESTONE VERIFICATION · #01</p>
          <h1>{milestone.title}</h1>
          <p>{milestone.description}</p>

          <div className="individualReviewTags">
            <span>{milestone.project}</span>
            <span>Demonstration review</span>
          </div>
        </div>
      </section>

      <div className="milestoneReviewGrid">
        <div className="individualReviewMain">
          <section className="individualReviewCard">
            <div className="individualReviewHeading">
              <h2>Milestone information</h2>
              <span>SUBMISSION DETAILS</span>
            </div>

            <div className="individualReviewFields">
              <div>
                <span>Milestone number</span>
                <strong>01</strong>
              </div>
              <div>
                <span>Project</span>
                <strong>{milestone.project}</strong>
              </div>
              <div>
                <span>Allocated funds</span>
                <strong>{milestone.amount}</strong>
              </div>
              <div>
                <span>Recipient wallet</span>
                <strong>{milestone.recipient.slice(0, 12)}...</strong>
              </div>
              <div>
                <span>Current status</span>
                <strong>Previously released</strong>
              </div>
            </div>
          </section>

          <section className="individualReviewCard">
            <div className="individualReviewHeading">
              <h2>Submitted evidence</h2>
              <span>DEMO DATA</span>
            </div>

            <div className="milestoneEvidencePlaceholder">
              <span>▤</span>
              <h3>No evidence documents connected</h3>
              <p>
                Evidence uploads and document verification will be
                connected through Supabase Storage.
              </p>
            </div>

            <div className="milestoneEvidenceNotice">
              <strong>Verification pending</strong>
              <p>
                Do not approve a milestone solely because an AI report
                recommends it. Supporting evidence must be examined
                independently.
              </p>
            </div>
          </section>

          <section className="individualReviewCard">
            <div className="individualReviewHeading">
              <h2>Reviewer decision</h2>
              <span>HUMAN APPROVAL</span>
            </div>

            <p className="decisionDescription">
              Select your assessment of this milestone.
            </p>

            <div className="decisionOptions">
              <button
                type="button"
                className={`decisionOption decisionApprove ${
                  decision === "Approve milestone"
                    ? "selectedDecision"
                    : ""
                }`}
                onClick={() => {
                  setDecision("Approve milestone");
                  setSubmitted(false);
                }}
              >
                <span>✓</span>
                <strong>Approve milestone</strong>
                <small>
                  Confirm that the milestone meets its requirements.
                </small>
              </button>

              <button
                type="button"
                className={`decisionOption decisionReject ${
                  decision === "Request more evidence"
                    ? "selectedDecision"
                    : ""
                }`}
                onClick={() => {
                  setDecision("Request more evidence");
                  setSubmitted(false);
                }}
              >
                <span>↻</span>
                <strong>Request more evidence</strong>
                <small>
                  Ask the project creator for additional proof.
                </small>
              </button>
            </div>

            <div className="decisionComment">
              <label htmlFor="milestoneComments">
                Reviewer comments
              </label>

              <textarea
                id="milestoneComments"
                rows={5}
                value={comments}
                onChange={(event) => {
                  setComments(event.target.value);
                  setSubmitted(false);
                }}
                placeholder="Explain your decision and provide relevant observations..."
              />
            </div>

            <div className="decisionActions">
              <span>
                {decision
                  ? `Selected: ${decision}`
                  : "Select a decision to continue."}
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
                <strong>Milestone decision preview</strong>
                <p>
                  Decision: <b>{decision}</b>
                </p>
                <p>
                  Comments: {comments.trim() || "No comments provided."}
                </p>
                <small>
                  Demonstration only. No reviewer approval has been
                  submitted to Solana.
                </small>
              </div>
            )}
          </section>
        </div>

        <aside className="individualReviewAside">
          <section className="individualReviewCard">
            <div className="individualReviewHeading">
              <h2>Approval progress</h2>
              <span>2 OF 3 REQUIRED</span>
            </div>

            <div className="approvalProgressNumber">
              <strong>2/3</strong>
              <span>Reviewer approvals</span>
            </div>

            <div className="approvalProgressTrack">
              <div className="approvalProgressFill" />
            </div>

            <p className="approvalProgressDescription">
              The smart contract requires at least two authorised
              reviewer approvals before milestone funds can be released.
            </p>

            <div className="reviewerList">
              {reviewers.map((reviewer) => (
                <div className="reviewerItem" key={reviewer.id}>
                  <div className="reviewerAvatar">
                    {reviewer.id}
                  </div>

                  <div className="reviewerInfo">
                    <strong>{reviewer.name}</strong>
                    <small>{reviewer.wallet}</small>
                  </div>

                  <span
                    className={
                      reviewer.status === "Approved"
                        ? "reviewerApproved"
                        : "reviewerPending"
                    }
                  >
                    {reviewer.status}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="individualReviewCard">
            <div className="individualReviewHeading">
              <h2>Escrow information</h2>
            </div>

            <div className="escrowInformation">
              <span>Milestone allocation</span>
              <strong>{milestone.amount}</strong>
            </div>

            <div className="escrowInformation">
              <span>Release status</span>
              <strong>Previously released</strong>
            </div>

            <div className="escrowInformation">
              <span>Network</span>
              <strong>Solana Devnet</strong>
            </div>

            <p className="escrowDisclaimer">
              These are demonstration details from the previously
              tested milestone lifecycle, not live blockchain data.
            </p>
          </section>
        </aside>
      </div>

      <section className="individualReviewNotice">
        <div>
          <span>ACCOUNTABILITY FIRST</span>
          <h2>
            Every milestone deserves evidence. Every approval matters.
          </h2>
        </div>

        <p>
          Reviewer decisions must be made independently. Actual approval
          recording and fund releases will be handled through the Verita
          Solana smart contract.
        </p>
      </section>

      <footer className="dashboardFooter">
        © 2026 Verita. Building trust through transparency.
      </footer>
    </div>
  );
}
