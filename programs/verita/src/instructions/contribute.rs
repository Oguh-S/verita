use anchor_lang::prelude::*;

use crate::{
    constants::*,
    error::ErrorCode,
    state::{ContributionReceipt, Project},
};

#[derive(Accounts)]
pub struct Contribute<'info> {
    #[account(mut)]
    pub donor: Signer<'info>,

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
        init_if_needed,
        payer = donor,
        space = 8 + ContributionReceipt::INIT_SPACE,
        seeds = [
            CONTRIBUTION_SEED,
            project.key().as_ref(),
            donor.key().as_ref()
        ],
        bump
    )]
    pub receipt: Account<'info, ContributionReceipt>,

    /// CHECK: The vault is validated using the project's PDA seeds
    /// and must be owned by the System Program.
    #[account(
        mut,
        seeds = [VAULT_SEED, project.key().as_ref()],
        bump = project.vault_bump,
        owner = system_program::ID
    )]
    pub vault: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,
}

pub fn handle_contribute(ctx: Context<Contribute>, amount: u64) -> Result<()> {
    require!(amount > 0, ErrorCode::InvalidContributionAmount);

    let project = &mut ctx.accounts.project;
    let receipt = &mut ctx.accounts.receipt;

    require!(
        project.status == STATUS_FUNDRAISING,
        ErrorCode::ProjectNotFundraising
    );

    // Prevent further contributions if this receipt was refunded.
    require!(!receipt.refunded, ErrorCode::AlreadyRefunded);

    // Initialise the receipt on the donor's first contribution.
    if receipt.project == Pubkey::default() {
        receipt.project = project.key();
        receipt.donor = ctx.accounts.donor.key();
        receipt.amount = 0;
        receipt.refunded = false;
        receipt.bump = ctx.bumps.receipt;
    } else {
        require_keys_eq!(
            receipt.project,
            project.key(),
            ErrorCode::InvalidContributionReceipt
        );

        require_keys_eq!(
            receipt.donor,
            ctx.accounts.donor.key(),
            ErrorCode::InvalidContributionReceipt
        );
    }

    // Calculate the new project funding total.
    let new_total = project
        .total_raised
        .checked_add(amount)
        .ok_or(ErrorCode::FundingTargetExceeded)?;

    require!(
        new_total <= project.target_amount,
        ErrorCode::FundingTargetExceeded
    );

    // Calculate the donor's updated contribution total.
    let new_receipt_amount = receipt
        .amount
        .checked_add(amount)
        .ok_or(ErrorCode::FundingTargetExceeded)?;

    // Transfer SOL from the donor into the project vault.
    let cpi_accounts = anchor_lang::system_program::Transfer {
        from: ctx.accounts.donor.to_account_info(),
        to: ctx.accounts.vault.to_account_info(),
    };

    let cpi_ctx = CpiContext::new(ctx.accounts.system_program.key(), cpi_accounts);

    anchor_lang::system_program::transfer(cpi_ctx, amount)?;

    // Update both accounting records.
    project.total_raised = new_total;
    receipt.amount = new_receipt_amount;

    msg!("Verita contribution successful");
    msg!("Donor: {}", ctx.accounts.donor.key());
    msg!("Contribution: {} lamports", amount);
    msg!(
        "Donor's total contribution: {} lamports",
        new_receipt_amount
    );
    msg!("Project total raised: {} lamports", new_total);

    Ok(())
}
