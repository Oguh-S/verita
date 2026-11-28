"use client";

import Link from "next/link";
import { useState } from "react";

type Milestone = {
  title: string;
  description: string;
  amount: string;
};

export default function NewProjectPage() {
  const [milestones, setMilestones] = useState<Milestone[]>([
    { title: "", description: "", amount: "" },
    { title: "", description: "", amount: "" },
    { title: "", description: "", amount: "" },
  ]);

  const [message, setMessage] = useState("");

  function updateMilestone(
    index: number,
    field: keyof Milestone,
    value: string
  ) {
    setMilestones((current) =>
      current.map((milestone, i) =>
        i === index ? { ...milestone, [field]: value } : milestone
      )
    );
  }

  function addMilestone() {
    setMilestones((current) => [
      ...current,
      { title: "", description: "", amount: "" },
    ]);
  }

  function removeMilestone(index: number) {
    setMilestones((current) =>
      current.filter((_, i) => i !== index)
    );
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(
      "Your project form is ready. Project submission will be enabled when the backend is connected."
    );
  }

  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome">
        <div>
          <span className="dashboardEyebrow">MAKE AN IMPACT</span>
          <h1>Submit a project</h1>
          <p>
            Tell us about your initiative and how you plan to create
            meaningful change in your community.
          </p>
        </div>
        <Link
          href="/dashboard/projects"
          className="dashboardSecondaryButton"
        >
          ← Back to projects
        </Link>
      </section>

      <form className="newProjectForm" onSubmit={handleSubmit}>
        <section className="newProjectSection">
          <div className="newProjectSectionHeading">
            <span>01</span>
            <div>
              <h2>Project overview</h2>
              <p>Start with the essential details of your initiative.</p>
            </div>
          </div>

          <div className="newProjectFields">
            <label className="newProjectField">
              Project title
              <input
                type="text"
                name="title"
                placeholder="e.g. Clean Water for Every Community"
                required
              />
            </label>

            <label className="newProjectField">
              Project category
              <select name="category" required defaultValue="">
                <option value="" disabled>Select a category</option>
                <option>Community Development</option>
                <option>Education</option>
                <option>Environment</option>
                <option>Healthcare</option>
                <option>Technology</option>
                <option>Other</option>
              </select>
            </label>

            <label className="newProjectField fullField">
              Short description
              <textarea
                name="shortDescription"
                rows={3}
                placeholder="Briefly explain what your project aims to achieve."
                required
              />
            </label>

            <label className="newProjectField fullField">
              Full project description
              <textarea
                name="description"
                rows={6}
                placeholder="Describe the problem, your proposed solution, the people who will benefit, and the expected impact."
                required
              />
            </label>

            <label className="newProjectField">
              Community / Location
              <input
                type="text"
                name="location"
                placeholder="e.g. Enugu, Nigeria"
                required
              />
            </label>

            <label className="newProjectField">
              Project image URL
              <input
                type="url"
                name="image"
                placeholder="https://example.com/image.jpg"
              />
            </label>
          </div>
        </section>

        <section className="newProjectSection">
          <div className="newProjectSectionHeading">
            <span>02</span>
            <div>
              <h2>Funding & delivery</h2>
              <p>Explain your funding target and where contributions should go.</p>
            </div>
          </div>

          <div className="newProjectFields">
            <label className="newProjectField">
              Funding goal (SOL)
              <input
                type="number"
                name="goal"
                min="0.01"
                step="0.01"
                placeholder="e.g. 5"
                required
              />
            </label>

            <label className="newProjectField">
              Recipient wallet address
              <input
                type="text"
                name="recipient"
                placeholder="Enter Solana wallet address"
                required
              />
            </label>
          </div>

          <div className="newProjectNotice">
            <strong>How funding works</strong>
            <p>
              Contributions will be held in Verita's Solana escrow
              system. Funds are released according to approved project
              milestones, not sent directly to the recipient at the
              point of contribution.
            </p>
          </div>
        </section>

        <section className="newProjectSection">
          <div className="newProjectSectionHeading">
            <span>03</span>
            <div>
              <h2>Project milestones</h2>
              <p>Break your project into clear, measurable stages.</p>
            </div>
          </div>

          <div className="newMilestoneList">
            {milestones.map((milestone, index) => (
              <div className="newMilestoneCard" key={index}>
                <div className="newMilestoneHeading">
                  <strong>Milestone {index + 1}</strong>
                  {milestones.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeMilestone(index)}
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="newProjectFields">
                  <label className="newProjectField fullField">
                    Milestone title
                    <input
                      type="text"
                      value={milestone.title}
                      onChange={(event) =>
                        updateMilestone(index, "title", event.target.value)
                      }
                      placeholder="e.g. Community assessment and planning"
                      required
                    />
                  </label>

                  <label className="newProjectField fullField">
                    What will be achieved?
                    <textarea
                      rows={3}
                      value={milestone.description}
                      onChange={(event) =>
                        updateMilestone(index, "description", event.target.value)
                      }
                      placeholder="Describe the expected outcome of this stage."
                      required
                    />
                  </label>

                  <label className="newProjectField">
                    Funds allocated (SOL)
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={milestone.amount}
                      onChange={(event) =>
                        updateMilestone(index, "amount", event.target.value)
                      }
                      placeholder="e.g. 1.5"
                      required
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="addMilestoneButton"
            onClick={addMilestone}
          >
            + Add another milestone
          </button>
        </section>

        <section className="newProjectSection">
          <div className="newProjectSectionHeading">
            <span>04</span>
            <div>
              <h2>Supporting evidence</h2>
              <p>Give reviewers material they can use to assess your proposal.</p>
            </div>
          </div>

          <div className="newProjectFields">
            <label className="newProjectField fullField">
              Evidence or supporting document URL
              <input
                type="url"
                name="evidence"
                placeholder="Link to a proposal, report, or supporting document"
              />
            </label>

            <label className="newProjectField fullField">
              Additional information
              <textarea
                name="additionalInfo"
                rows={4}
                placeholder="Add any other information reviewers should know."
              />
            </label>
          </div>

          <div className="newProjectNotice evidenceNotice">
            <strong>What happens next?</strong>
            <p>
              Verita's AI-assisted assessment will help review your
              proposal and supporting evidence. Human reviewers will
              make the final assessment decisions.
            </p>
          </div>
        </section>

        {message && <p className="newProjectMessage">{message}</p>}

        <div className="newProjectFormActions">
          <Link
            href="/dashboard/projects"
            className="dashboardSecondaryButton"
          >
            Cancel
          </Link>
          <button type="submit" className="dashboardPrimaryButton">
            Submit project for review →
          </button>
        </div>
      </form>

      <footer className="dashboardFooter">
        <span>© 2026 Verita. Funding with purpose.</span>
        <Link href="/about">About Verita</Link>
      </footer>
    </div>
  );
}
