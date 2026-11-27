use anchor_lang::prelude::*;

use crate::{constants::CONFIG_SEED, error::ErrorCode, state::PlatformConfig};

#[derive(Accounts)]
pub struct AcceptAdmin<'info> {
    pub new_admin: Signer<'info>,

    #[account(
        mut,
        seeds = [CONFIG_SEED],
        bump = config.bump
    )]
    pub config: Account<'info, PlatformConfig>,
}

pub fn handle_accept_admin(ctx: Context<AcceptAdmin>) -> Result<()> {
    let config = &mut ctx.accounts.config;

    // A pending administrator must exist.
    let pending_admin = config.pending_admin.ok_or(ErrorCode::NoPendingAdmin)?;

    // Only the nominated wallet can accept.
    require_keys_eq!(
        ctx.accounts.new_admin.key(),
        pending_admin,
        ErrorCode::UnauthorizedAdmin
    );

    // The nominated administrator must not be a reviewer.
    for reviewer in config.reviewers.iter() {
        require_keys_neq!(pending_admin, *reviewer, ErrorCode::AdminCannotBeReviewer);
    }

    config.admin = pending_admin;
    config.pending_admin = None;

    msg!("Administrator transfer completed");
    msg!("New administrator: {}", config.admin);

    Ok(())
}
