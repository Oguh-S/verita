use anchor_lang::prelude::*;

use crate::{
    constants::*,
    error::ErrorCode,
    state::{PlatformConfig, Project},
};

#[derive(Accounts)]
#[instruction(project_id: u64)]
pub struct InitializeProject<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,

    #[account(
        seeds = [CONFIG_SEED],
        bump = config.bump
    )]
    pub config: Account<'info, PlatformConfig>,

    /// CHECK: The recipient address is stored in the project.
    pub recipient: UncheckedAccount<'info>,

    #[account(
        init,
        payer = creator,
        space = 8 + Project::INIT_SPACE,
        seeds = [
            PROJECT_SEED,
            creator.key().as_ref(),
            &project_id.to_le_bytes()
        ],
        bump
    )]
    pub project: Account<'info, Project>,

    /// CHECK: This is a system-owned PDA used as the project's SOL vault.
    #[account(
        seeds = [VAULT_SEED, project.key().as_ref()],
        bump,
        owner = system_program::ID
    )]
    pub vault: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,
}

pub fn handle_initialize_project(
    ctx: Context<InitializeProject>,
    project_id: u64,
    target_amount: u64,
) -> Result<()> {
    require!(target_amount > 0, ErrorCode::InvalidTargetAmount);

    let project = &mut ctx.accounts.project;

    project.project_id = project_id;
    project.creator = ctx.accounts.creator.key();
    project.recipient = ctx.accounts.recipient.key();
    project.reviewers = ctx.accounts.config.reviewers;
    project.target_amount = target_amount;
    project.total_raised = 0;
    project.released_amount = 0;
    project.refunded_amount = 0;
    project.allocated_amount = 0;
    project.status = STATUS_FUNDRAISING;
    project.bump = ctx.bumps.project;
    project.vault_bump = ctx.bumps.vault;

    msg!("Verita project initialized successfully");
    msg!("Project ID: {}", project_id);
    msg!("Funding target: {} lamports", target_amount);
    msg!("Authorised reviewers copied from platform configuration");

    Ok(())
}
