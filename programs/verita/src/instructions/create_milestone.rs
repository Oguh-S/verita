use anchor_lang::prelude::*;

use crate::{
    constants::*,
    error::ErrorCode,
    state::{Milestone, Project},
};

#[derive(Accounts)]
#[instruction(milestone_id: u64)]
pub struct CreateMilestone<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,

    #[account(
        mut,
        seeds = [
            PROJECT_SEED,
            project.creator.as_ref(),
            &project.project_id.to_le_bytes()
        ],
        bump = project.bump
    )]
    pub project: Account<'info, Project>,

    #[account(
        init,
        payer = creator,
        space = 8 + Milestone::INIT_SPACE,
        seeds = [
            MILESTONE_SEED,
            project.key().as_ref(),
            &milestone_id.to_le_bytes()
        ],
        bump
    )]
    pub milestone: Account<'info, Milestone>,

    pub system_program: Program<'info, System>,
}

pub fn handle_create_milestone(
    ctx: Context<CreateMilestone>,
    milestone_id: u64,
    amount: u64,
) -> Result<()> {
    // Only the registered project creator can create milestones.
    require_keys_eq!(
        ctx.accounts.creator.key(),
        ctx.accounts.project.creator,
        ErrorCode::UnauthorizedProjectCreator
    );

    // Milestones can only be defined while the project is fundraising.
    require!(
        ctx.accounts.project.status == STATUS_FUNDRAISING,
        ErrorCode::ProjectNotFundraising
    );

    // A milestone must have a positive allocation.
    require!(amount > 0, ErrorCode::InvalidMilestoneAmount);

    // Calculate the new total allocation safely.
    let new_allocated_amount = ctx
        .accounts
        .project
        .allocated_amount
        .checked_add(amount)
        .ok_or(ErrorCode::MilestoneAllocationExceeded)?;

    // All milestone allocations combined must stay within the target.
    require!(
        new_allocated_amount <= ctx.accounts.project.target_amount,
        ErrorCode::MilestoneAllocationExceeded
    );

    // Save the updated allocation on the project.
    ctx.accounts.project.allocated_amount = new_allocated_amount;

    // Initialize the milestone account.
    let milestone = &mut ctx.accounts.milestone;

    milestone.project = ctx.accounts.project.key();
    milestone.milestone_id = milestone_id;
    milestone.amount = amount;
    milestone.approvals = [false; 3];
    milestone.released = false;
    milestone.bump = ctx.bumps.milestone;

    msg!("Verita milestone created successfully");
    msg!("Milestone ID: {}", milestone_id);
    msg!("Milestone allocation: {} lamports", amount);
    msg!("Total allocated: {} lamports", new_allocated_amount);

    Ok(())
}
