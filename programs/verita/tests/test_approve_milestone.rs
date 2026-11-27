use {
    anchor_lang::{
        prelude::Pubkey, solana_program::system_program, AccountDeserialize, InstructionData,
        ToAccountMetas,
    },
    litesvm::LiteSVM,
    solana_keypair::Keypair,
    solana_message::{Message, VersionedMessage},
    solana_signer::Signer,
    solana_transaction::versioned::VersionedTransaction,
};

// Submit an approval transaction.
fn approve_milestone(
    svm: &mut LiteSVM,
    program_id: Pubkey,
    reviewer: &Keypair,
    project: Pubkey,
    milestone: Pubkey,
) -> bool {
    let instruction = anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
        program_id,
        &verita::instruction::ApproveMilestone {}.data(),
        verita::accounts::ApproveMilestone {
            reviewer: reviewer.pubkey(),
            project,
            milestone,
        }
        .to_account_metas(None),
    );

    let message = Message::new_with_blockhash(
        &[instruction],
        Some(&reviewer.pubkey()),
        &svm.latest_blockhash(),
    );

    let transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(message), &[reviewer]).unwrap();

    svm.send_transaction(transaction).is_ok()
}

#[test]
fn test_approve_milestone() {
    let program_id = verita::id();

    let admin = Keypair::new();
    let creator = Keypair::new();
    let recipient = Keypair::new();
    let outsider = Keypair::new();

    let reviewer1 = Keypair::new();
    let reviewer2 = Keypair::new();
    let reviewer3 = Keypair::new();

    let reviewers = [reviewer1.pubkey(), reviewer2.pubkey(), reviewer3.pubkey()];

    let project_id = 1u64;
    let milestone_id = 1u64;
    let target_amount = 5_000_000_000u64;
    let milestone_amount = 2_000_000_000u64;

    // Derive the platform configuration PDA.
    let (config, _) = Pubkey::find_program_address(&[verita::constants::CONFIG_SEED], &program_id);

    // Derive the project PDA.
    let (project, _) = Pubkey::find_program_address(
        &[
            verita::constants::PROJECT_SEED,
            creator.pubkey().as_ref(),
            &project_id.to_le_bytes(),
        ],
        &program_id,
    );

    // Derive the milestone PDA.
    let (milestone, _) = Pubkey::find_program_address(
        &[
            verita::constants::MILESTONE_SEED,
            project.as_ref(),
            &milestone_id.to_le_bytes(),
        ],
        &program_id,
    );

    // Start LiteSVM and load the program.
    let mut svm = LiteSVM::new();

    let bytes = include_bytes!(concat!(env!("CARGO_TARGET_TMPDIR"), "/../deploy/verita.so"));

    svm.add_program(program_id, bytes).unwrap();

    // Fund all wallets that will submit transactions.
    for wallet in [
        &admin, &creator, &outsider, &reviewer1, &reviewer2, &reviewer3,
    ] {
        svm.airdrop(&wallet.pubkey(), 2_000_000_000).unwrap();
    }

    // STEP 1: Initialize platform configuration.
    let config_instruction = anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
        program_id,
        &verita::instruction::InitializeConfig { reviewers }.data(),
        verita::accounts::InitializeConfig {
            admin: admin.pubkey(),
            config,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );

    let config_message = Message::new_with_blockhash(
        &[config_instruction],
        Some(&admin.pubkey()),
        &svm.latest_blockhash(),
    );

    let config_transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(config_message), &[&admin]).unwrap();

    svm.send_transaction(config_transaction)
        .expect("Platform configuration initialization failed");

    println!("Platform configuration initialized!");

    // STEP 2: Initialize the project.
    let (vault, _) = Pubkey::find_program_address(
        &[verita::constants::VAULT_SEED, project.as_ref()],
        &program_id,
    );

    let project_instruction = anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
        program_id,
        &verita::instruction::InitializeProject {
            project_id,
            target_amount,
        }
        .data(),
        verita::accounts::InitializeProject {
            creator: creator.pubkey(),
            config,
            recipient: recipient.pubkey(),
            project,
            vault,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );

    let project_message = Message::new_with_blockhash(
        &[project_instruction],
        Some(&creator.pubkey()),
        &svm.latest_blockhash(),
    );

    let project_transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(project_message), &[&creator])
            .unwrap();

    svm.send_transaction(project_transaction)
        .expect("Project initialization failed");

    println!("Project initialized!");

    // STEP 3: Create a milestone.
    let create_instruction = anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
        program_id,
        &verita::instruction::CreateMilestone {
            milestone_id,
            amount: milestone_amount,
        }
        .data(),
        verita::accounts::CreateMilestone {
            creator: creator.pubkey(),
            project,
            milestone,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );

    let create_message = Message::new_with_blockhash(
        &[create_instruction],
        Some(&creator.pubkey()),
        &svm.latest_blockhash(),
    );

    let create_transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(create_message), &[&creator])
            .unwrap();

    svm.send_transaction(create_transaction)
        .expect("Milestone creation failed");

    println!("Milestone created!");

    // STEP 4: Reject an unauthorised wallet.
    assert!(
        !approve_milestone(&mut svm, program_id, &outsider, project, milestone,),
        "An unauthorised wallet was allowed to approve"
    );

    println!("Unauthorised reviewer correctly rejected!");

    // STEP 5: First authorised reviewer approves.
    assert!(
        approve_milestone(&mut svm, program_id, &reviewer1, project, milestone,),
        "First reviewer approval failed"
    );

    println!("Reviewer 1 approval recorded!");

    // Verify the first approval.
    let account = svm.get_account(&milestone).unwrap();
    let mut data: &[u8] = &account.data;

    let state = verita::state::Milestone::try_deserialize(&mut data).unwrap();

    assert_eq!(state.approvals, [true, false, false]);
    assert!(!state.released);

    // STEP 6: Reject a duplicate approval.
    assert!(
        !approve_milestone(&mut svm, program_id, &reviewer1, project, milestone,),
        "Duplicate approval was accepted"
    );

    println!("Duplicate approval correctly rejected!");

    // STEP 7: Second authorised reviewer approves.
    assert!(
        approve_milestone(&mut svm, program_id, &reviewer2, project, milestone,),
        "Second reviewer approval failed"
    );

    println!("Reviewer 2 approval recorded!");

    // STEP 8: Verify the 2-of-3 approval threshold.
    let account = svm.get_account(&milestone).unwrap();
    let mut data: &[u8] = &account.data;

    let final_state = verita::state::Milestone::try_deserialize(&mut data).unwrap();

    assert_eq!(final_state.approvals, [true, true, false]);

    let approval_count = final_state
        .approvals
        .iter()
        .filter(|approved| **approved)
        .count();

    assert_eq!(approval_count, 2);
    assert!(!final_state.released);

    println!("Two out of three reviewers have approved!");
    println!("Milestone is eligible for fund release.");
    println!("All milestone approval tests passed!");
}
