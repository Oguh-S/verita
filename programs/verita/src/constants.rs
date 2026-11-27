use anchor_lang::prelude::*;

// Verita project account seed
#[constant]
pub const PROJECT_SEED: &[u8] = b"project";

// Verita escrow vault seed
#[constant]
pub const VAULT_SEED: &[u8] = b"vault";

// Platform configuration account seed
#[constant]
pub const CONFIG_SEED: &[u8] = b"config";

// Verita milestone account seed
#[constant]
pub const MILESTONE_SEED: &[u8] = b"milestone";

// Project statuses
pub const STATUS_FUNDRAISING: u8 = 0;
pub const STATUS_PAUSED: u8 = 1;
pub const STATUS_COMPLETED: u8 = 2;
pub const STATUS_CANCELLED: u8 = 3;

// Individual donor contribution receipt PDA seed
#[constant]
pub const CONTRIBUTION_SEED: &[u8] = b"contribution";
