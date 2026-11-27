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

// Helper function to submit a create_milestone instruction.
fn create_milestone(
    svm: &mut LiteSVM,
    program_id: Pubkey,
    creator: &Keypair,
    project: Pubkey,
    milestone_id: u64,
    amount: u64,
) -> bool {
    let (milestone, _) = Pubkey::find_program_address(
        &[
            verita::constants::MILESTONE_SEED,
            project.as_ref(),
            &milestone_id.to_le_bytes(),
        ],
        &program_id,
    );

    let instruction = anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
        program_id,
        &verita::instruction::CreateMilestone {
            milestone_id,
            amount,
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

    let message = Message::new_with_blockhash(
        &[instruction],
        Some(&creator.pubkey()),
        &svm.latest_blockhash(),
    );

    let transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(message), &[creator]).unwrap();

    svm.send_transaction(transaction).is_ok()
}

#[test]
fn test_create_milestone() {
    let program_id = verita::id();

    // Create administrator, creator, recipient and reviewers.
    let admin = Keypair::new();
    let creator = Keypair::new();
    let attacker = Keypair::new();
    let recipient = Keypair::new();

    let reviewer1 = Keypair::new();
    let reviewer2 = Keypair::new();
    let reviewer3 = Keypair::new();

    let reviewers = [reviewer1.pubkey(), reviewer2.pubkey(), reviewer3.pubkey()];

    let project_id = 1u64;
    let target_amount = 5_000_000_000u64; // 5 SOL

    // Derive platform configuration PDA.
    let (config, _) = Pubkey::find_program_address(&[verita::constants::CONFIG_SEED], &program_id);

    // Derive project PDA.
    let (project, _) = Pubkey::find_program_address(
        &[
            verita::constants::PROJECT_SEED,
            creator.pubkey().as_ref(),
            &project_id.to_le_bytes(),
        ],
        &program_id,
    );

    // Start LiteSVM and load the Verita program.
    let mut svm = LiteSVM::new();

    let bytes = include_bytes!(concat!(env!("CARGO_TARGET_TMPDIR"), "/../deploy/verita.so"));

    svm.add_program(program_id, bytes).unwrap();

    // Fund the wallets that will submit transactions.
    svm.airdrop(&admin.pubkey(), 2_000_000_000).unwrap();
    svm.airdrop(&creator.pubkey(), 5_000_000_000).unwrap();
    svm.airdrop(&attacker.pubkey(), 2_000_000_000).unwrap();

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

    // STEP 2: Initialize the project.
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
            vault: Pubkey::find_program_address(
                &[verita::constants::VAULT_SEED, project.as_ref()],
                &program_id,
            )
            .0,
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

    println!("Project initialized successfully!");

    // STEP 3: Create a valid 2 SOL milestone.
    let first_milestone_amount = 2_000_000_000u64;

    assert!(
        create_milestone(
            &mut svm,
            program_id,
            &creator,
            project,
            1,
            first_milestone_amount,
        ),
        "Valid milestone creation failed"
    );

    println!("Valid 2 SOL milestone created successfully!");

    // Derive the first milestone PDA and inspect its account.
    let (first_milestone, _) = Pubkey::find_program_address(
        &[
            verita::constants::MILESTONE_SEED,
            project.as_ref(),
            &1u64.to_le_bytes(),
        ],
        &program_id,
    );

    let milestone_account = svm.get_account(&first_milestone).unwrap();
    let mut milestone_data: &[u8] = &milestone_account.data;

    let milestone_state = verita::state::Milestone::try_deserialize(&mut milestone_data).unwrap();

    assert_eq!(milestone_state.project, project);
    assert_eq!(milestone_state.milestone_id, 1);
    assert_eq!(milestone_state.amount, first_milestone_amount);
    assert_eq!(milestone_state.approvals, [false; 3]);
    assert!(!milestone_state.released);

    println!("Milestone account data verified!");

    // STEP 4: Verify that the project allocation increased.
    let project_account = svm.get_account(&project).unwrap();
    let mut project_data: &[u8] = &project_account.data;

    let project_state = verita::state::Project::try_deserialize(&mut project_data).unwrap();

    assert_eq!(project_state.allocated_amount, first_milestone_amount);

    println!("Project allocation correctly updated!");

    // STEP 5: Reject an allocation that would exceed the 5 SOL target.
    assert!(
        !create_milestone(&mut svm, program_id, &creator, project, 2, 4_000_000_000,),
        "An allocation exceeding the project target was accepted"
    );

    println!("Excessive milestone allocation correctly rejected!");

    // STEP 6: Reject a milestone with zero allocation.
    assert!(
        !create_milestone(&mut svm, program_id, &creator, project, 3, 0,),
        "A zero-amount milestone was accepted"
    );

    println!("Zero-amount milestone correctly rejected!");

    // STEP 7: Reject a wallet that is not the project creator.
    assert!(
        !create_milestone(&mut svm, program_id, &attacker, project, 4, 1_000_000_000,),
        "An unauthorized wallet created a milestone"
    );

    println!("Unauthorized milestone creation correctly rejected!");

    // STEP 8: Confirm failed attempts did not change the allocation.
    let project_account = svm.get_account(&project).unwrap();
    let mut project_data: &[u8] = &project_account.data;

    let final_project_state = verita::state::Project::try_deserialize(&mut project_data).unwrap();

    assert_eq!(final_project_state.allocated_amount, first_milestone_amount);

    println!("Failed attempts did not change project allocation!");
    println!("All milestone creation tests passed!");
}
