use anchor_lang::prelude::*;

use crate::{
    constants::*,
    error::ErrorCode,
    state::{Milestone, Project},
};

#[derive(Accounts)]
pub struct ReleaseFunds<'info> {
    // Anyone can trigger a release once the required approvals exist.
    pub caller: Signer<'info>,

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

    /// CHECK: Validated using the project's vault PDA seeds and System Program ownership.
    #[account(
        mut,
        seeds = [VAULT_SEED, project.key().as_ref()],
        bump = project.vault_bump,
        owner = system_program::ID
    )]
    pub vault: UncheckedAccount<'info>,

    /// CHECK: Must match the recipient address registered in the project.
    #[account(
        mut,
        address = project.recipient
    )]
    pub recipient: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,
}

pub fn handle_release_funds(ctx: Context<ReleaseFunds>) -> Result<()> {
    // Funds cannot be released once the project is no longer fundraising.
    require!(
        ctx.accounts.project.status == STATUS_FUNDRAISING,
        ErrorCode::ProjectNotFundraising
    );

    let milestone = &ctx.accounts.milestone;
    let project = &ctx.accounts.project;

    // A milestone cannot be paid more than once.
    require!(!milestone.released, ErrorCode::MilestoneAlreadyReleased);

    // Count the approvals recorded by the three authorised reviewers.
    let approval_count = milestone
        .approvals
        .iter()
        .filter(|approved| **approved)
        .count();

    // Require at least two approvals.
    require!(
        approval_count >= 2,
        ErrorCode::InsufficientMilestoneApprovals
    );

    // Ensure the milestone amount does not exceed the project's
    // remaining raised funds.
    let available_amount = project
        .total_raised
        .checked_sub(project.released_amount)
        .ok_or(ErrorCode::ExceedsAvailableBalance)?;

    require!(
        milestone.amount <= available_amount,
        ErrorCode::ExceedsAvailableBalance
    );

    // Ensure cumulative releases never exceed allocated milestone funds.
    let new_released_amount = project
        .released_amount
        .checked_add(milestone.amount)
        .ok_or(ErrorCode::ReleasedAmountExceedsAllocation)?;

    require!(
        new_released_amount <= project.allocated_amount,
        ErrorCode::ReleasedAmountExceedsAllocation
    );

    // Confirm that the vault actually holds enough SOL.
    require!(
        ctx.accounts.vault.lamports() >= milestone.amount,
        ErrorCode::InsufficientEscrowBalance
    );

    let amount = milestone.amount;
    let project_key = ctx.accounts.project.key();
    let bump = [ctx.accounts.project.vault_bump];

    // Sign for the vault PDA using its original seeds.
    let signer_seeds: &[&[u8]] = &[VAULT_SEED, project_key.as_ref(), &bump];

    let signer = &[signer_seeds];

    // Transfer the milestone's predefined amount to the
    // project's registered recipient.
    let cpi_accounts = anchor_lang::system_program::Transfer {
        from: ctx.accounts.vault.to_account_info(),
        to: ctx.accounts.recipient.to_account_info(),
    };

    let cpi_ctx =
        CpiContext::new_with_signer(ctx.accounts.system_program.key(), cpi_accounts, signer);

    anchor_lang::system_program::transfer(cpi_ctx, amount)?;

    // Update the on-chain accounting after the transfer succeeds.
    let project = &mut ctx.accounts.project;
    project.released_amount = new_released_amount;

    ctx.accounts.milestone.released = true;

    msg!("Verita milestone funds released successfully");
    msg!("Milestone ID: {}", ctx.accounts.milestone.milestone_id);
    msg!("Recipient: {}", ctx.accounts.recipient.key());
    msg!("Amount released: {} lamports", amount);
    msg!("Total released: {} lamports", project.released_amount);

    Ok(())
}
