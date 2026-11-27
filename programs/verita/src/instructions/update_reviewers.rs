use anchor_lang::prelude::*;

use crate::{constants::CONFIG_SEED, error::ErrorCode, state::PlatformConfig};

#[derive(Accounts)]
pub struct UpdateReviewers<'info> {
    pub admin: Signer<'info>,

    #[account(
        mut,
        seeds = [CONFIG_SEED],
        bump = config.bump,
        has_one = admin @ ErrorCode::UnauthorizedAdmin
    )]
    pub config: Account<'info, PlatformConfig>,
}

pub fn handle_update_reviewers(
    ctx: Context<UpdateReviewers>,
    reviewers: [Pubkey; 3],
) -> Result<()> {
    // Ensure all three reviewer addresses are different.
    require!(
        reviewers[0] != reviewers[1]
            && reviewers[0] != reviewers[2]
            && reviewers[1] != reviewers[2],
        ErrorCode::DuplicateReviewer
    );

    // The administrator cannot also be a reviewer.
    for reviewer in reviewers.iter() {
        require_keys_neq!(
            *reviewer,
            ctx.accounts.admin.key(),
            ErrorCode::AdminCannotBeReviewer
        );
    }

    // A pending administrator cannot be registered as a reviewer.
    if let Some(pending_admin) = ctx.accounts.config.pending_admin {
        for reviewer in reviewers.iter() {
            require_keys_neq!(*reviewer, pending_admin, ErrorCode::InvalidAdminTransfer);
        }
    }

    ctx.accounts.config.reviewers = reviewers;

    msg!("Platform reviewers updated successfully");

    Ok(())
}
