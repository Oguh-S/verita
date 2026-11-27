use anchor_lang::prelude::*;

#[error_code]
pub enum ErrorCode {
    #[msg("The funding target must be greater than zero")]
    InvalidTargetAmount,

    #[msg("Only the project creator can perform this action")]
    UnauthorizedProjectCreator,

    #[msg("The project is not accepting contributions")]
    ProjectNotFundraising,

    #[msg("Insufficient funds in the escrow vault")]
    InsufficientEscrowBalance,

    #[msg("This milestone has already been released")]
    MilestoneAlreadyReleased,

    #[msg("The requested amount exceeds the available balance")]
    ExceedsAvailableBalance,

    #[msg("The project has been cancelled")]
    ProjectCancelled,

    #[msg("Contribution amount must be greater than zero")]
    InvalidContributionAmount,

    #[msg("Contribution would exceed the project's funding target")]
    FundingTargetExceeded,

    #[msg("All three reviewer addresses must be different")]
    DuplicateReviewer,

    #[msg("The platform administrator cannot be a reviewer")]
    AdminCannotBeReviewer,

    #[msg("Only the current platform administrator can perform this action")]
    UnauthorizedAdmin,

    #[msg("The proposed administrator address is invalid")]
    InvalidAdminTransfer,

    #[msg("There is no pending administrator transfer")]
    NoPendingAdmin,

    #[msg("Milestone amount must be greater than zero")]
    InvalidMilestoneAmount,

    #[msg("Total milestone allocations cannot exceed the project funding target")]
    MilestoneAllocationExceeded,

    #[msg("This wallet is not an authorised project reviewer")]
    UnauthorizedReviewer,

    #[msg("This reviewer has already approved the milestone")]
    DuplicateApproval,

    #[msg("At least two authorised reviewers must approve this milestone")]
    InsufficientMilestoneApprovals,

    #[msg("The recipient does not match the project's registered recipient")]
    InvalidMilestoneRecipient,

    #[msg("The contribution receipt does not match the donor and project")]
    InvalidContributionReceipt,

    #[msg("The project cannot be cancelled after milestone funds have been released")]
    ProjectCannotBeCancelled,

    #[msg("The project must be cancelled before donors can claim refunds")]
    ProjectNotCancelled,

    #[msg("This contribution has already been refunded")]
    AlreadyRefunded,

    #[msg("No contribution is available to refund")]
    NoContributionToRefund,

    #[msg("Refund amount exceeds the project's refundable balance")]
    RefundAmountExceeded,
    #[msg("Total released funds cannot exceed allocated milestone funds")]
    ReleasedAmountExceedsAllocation,
}
