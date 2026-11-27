use anchor_lang::prelude::*;

use crate::{
    constants::*,
    error::ErrorCode,
    state::{Milestone, Project},
};

#[derive(Accounts)]
pub struct ApproveMilestone<'info> {
    pub reviewer: Signer<'info>,

    #[account(
        seeds = [
            PROJECT_SEED,
            project.creator.as_ref(),
            &project.project_id.to_le_bytes()
        ],
        bump = project.bump
    )]
    pub project: Account<'info, Project>,

    #[account(
        mut,
        seeds = [
            MILESTONE_SEED,
            project.key().as_ref(),
            &milestone.milestone_id.to_le_bytes()
        ],
        bump = milestone.bump,
        has_one = project
    )]
    pub milestone: Account<'info, Milestone>,
}

pub fn handle_approve_milestone(ctx: Context<ApproveMilestone>) -> Result<()> {
    // Approvals are only permitted while the project is fundraising.
    require!(
        ctx.accounts.project.status == STATUS_FUNDRAISING,
        ErrorCode::ProjectNotFundraising
    );

    let reviewer_key = ctx.accounts.reviewer.key();

    // Find the reviewer's position in the authorised reviewer list.
    let reviewer_index = ctx
        .accounts
        .project
        .reviewers
        .iter()
        .position(|authorised_reviewer| *authorised_reviewer == reviewer_key)
        .ok_or(ErrorCode::UnauthorizedReviewer)?;

    let milestone = &mut ctx.accounts.milestone;

    // A released milestone cannot receive further approvals.
    require!(!milestone.released, ErrorCode::MilestoneAlreadyReleased);

    // Prevent the same reviewer from approving twice.
    require!(
        !milestone.approvals[reviewer_index],
        ErrorCode::DuplicateApproval
    );

    // Record this reviewer's approval.
    milestone.approvals[reviewer_index] = true;

    let approval_count = milestone
        .approvals
        .iter()
        .filter(|approved| **approved)
        .count();

    msg!("Milestone approval recorded");
    msg!("Reviewer: {}", reviewer_key);
    msg!("Milestone ID: {}", milestone.milestone_id);
    msg!("Approvals received: {}/3", approval_count);

    if approval_count >= 2 {
        msg!("Milestone has reached the 2-of-3 approval threshold");
    }

    Ok(())
}
