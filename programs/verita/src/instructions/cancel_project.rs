use anchor_lang::prelude::*;

use crate::{constants::*, error::ErrorCode, state::Project};

#[derive(Accounts)]
pub struct CancelProject<'info> {
    pub creator: Signer<'info>,

    #[account(
        mut,
        seeds = [
            PROJECT_SEED,
            project.creator.as_ref(),
            &project.project_id.to_le_bytes()
        ],
        bump = project.bump,
        has_one = creator @ ErrorCode::UnauthorizedProjectCreator
    )]
    pub project: Account<'info, Project>,
}

pub fn handle_cancel_project(ctx: Context<CancelProject>) -> Result<()> {
    let project = &mut ctx.accounts.project;

    // Only projects that are still fundraising can be cancelled.
    require!(
        project.status == STATUS_FUNDRAISING,
        ErrorCode::ProjectNotFundraising
    );

    // Cancellation is not permitted after any milestone payment.
    require!(
        project.released_amount == 0,
        ErrorCode::ProjectCannotBeCancelled
    );

    // Mark the project as cancelled.
    project.status = STATUS_CANCELLED;

    msg!("Verita project cancelled successfully");
    msg!("Project ID: {}", project.project_id);
    msg!("Creator: {}", project.creator);
    msg!(
        "Total raised before cancellation: {} lamports",
        project.total_raised
    );

    Ok(())
}
