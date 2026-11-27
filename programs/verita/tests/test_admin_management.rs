use {
    anchor_lang::{
        prelude::Pubkey,
        solana_program::{instruction::Instruction, system_program},
        AccountDeserialize, InstructionData, ToAccountMetas,
    },
    litesvm::LiteSVM,
    solana_keypair::Keypair,
    solana_message::{Message, VersionedMessage},
    solana_signer::Signer,
    solana_transaction::versioned::VersionedTransaction,
};

fn execute(svm: &mut LiteSVM, instruction: Instruction, signer: &Keypair) -> bool {
    let blockhash = svm.latest_blockhash();

    let message = Message::new_with_blockhash(&[instruction], Some(&signer.pubkey()), &blockhash);

    let signers: [&dyn Signer; 1] = [signer];

    let transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(message), &signers).unwrap();

    svm.send_transaction(transaction).is_ok()
}

#[test]
fn test_admin_management() {
    let program_id = verita::id();

    let admin = Keypair::new();
    let attacker = Keypair::new();
    let new_admin = Keypair::new();

    let reviewer1 = Keypair::new();
    let reviewer2 = Keypair::new();
    let reviewer3 = Keypair::new();

    let reviewer4 = Keypair::new();
    let reviewer5 = Keypair::new();
    let reviewer6 = Keypair::new();

    let reviewers = [reviewer1.pubkey(), reviewer2.pubkey(), reviewer3.pubkey()];

    let updated_reviewers = [reviewer4.pubkey(), reviewer5.pubkey(), reviewer6.pubkey()];

    let (config, _) = Pubkey::find_program_address(&[verita::constants::CONFIG_SEED], &program_id);

    let mut svm = LiteSVM::new();

    let bytes = include_bytes!(concat!(env!("CARGO_TARGET_TMPDIR"), "/../deploy/verita.so"));

    svm.add_program(program_id, bytes).unwrap();

    // Fund wallets that will submit transactions.
    svm.airdrop(&admin.pubkey(), 2_000_000_000).unwrap();
    svm.airdrop(&attacker.pubkey(), 2_000_000_000).unwrap();
    svm.airdrop(&new_admin.pubkey(), 2_000_000_000).unwrap();

    // 1. Initialize platform configuration.
    let initialize_ix = Instruction::new_with_bytes(
        program_id,
        &verita::instruction::InitializeConfig { reviewers }.data(),
        verita::accounts::InitializeConfig {
            admin: admin.pubkey(),
            config,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );

    assert!(
        execute(&mut svm, initialize_ix, &admin),
        "Configuration initialization failed"
    );

    println!("Platform configuration initialized!");

    // 2. Reject an unauthorized reviewer update.
    let unauthorized_update_ix = Instruction::new_with_bytes(
        program_id,
        &verita::instruction::UpdateReviewers {
            reviewers: updated_reviewers,
        }
        .data(),
        verita::accounts::UpdateReviewers {
            admin: attacker.pubkey(),
            config,
        }
        .to_account_metas(None),
    );

    assert!(
        !execute(&mut svm, unauthorized_update_ix, &attacker),
        "Unauthorized reviewer update was accepted"
    );

    println!("Unauthorized reviewer update correctly rejected!");

    // 3. Reject duplicate reviewer addresses.
    let duplicate_reviewers = [reviewer4.pubkey(), reviewer4.pubkey(), reviewer6.pubkey()];

    let duplicate_update_ix = Instruction::new_with_bytes(
        program_id,
        &verita::instruction::UpdateReviewers {
            reviewers: duplicate_reviewers,
        }
        .data(),
        verita::accounts::UpdateReviewers {
            admin: admin.pubkey(),
            config,
        }
        .to_account_metas(None),
    );

    assert!(
        !execute(&mut svm, duplicate_update_ix, &admin),
        "Duplicate reviewer addresses were accepted"
    );

    println!("Duplicate reviewer addresses correctly rejected!");

    // 4. Allow the administrator to update reviewers.
    let valid_update_ix = Instruction::new_with_bytes(
        program_id,
        &verita::instruction::UpdateReviewers {
            reviewers: updated_reviewers,
        }
        .data(),
        verita::accounts::UpdateReviewers {
            admin: admin.pubkey(),
            config,
        }
        .to_account_metas(None),
    );

    assert!(
        execute(&mut svm, valid_update_ix, &admin),
        "Valid reviewer update failed"
    );

    println!("Authorized reviewer update succeeded!");

    // 5. Propose a new administrator.
    let propose_ix = Instruction::new_with_bytes(
        program_id,
        &verita::instruction::ProposeAdmin {
            new_admin: new_admin.pubkey(),
        }
        .data(),
        verita::accounts::ProposeAdmin {
            admin: admin.pubkey(),
            config,
        }
        .to_account_metas(None),
    );

    assert!(
        execute(&mut svm, propose_ix, &admin),
        "Administrator nomination failed"
    );

    println!("New administrator successfully nominated!");

    // 6. Reject adding the pending administrator as a reviewer.
    let conflicting_reviewers = [new_admin.pubkey(), reviewer5.pubkey(), reviewer6.pubkey()];

    let conflicting_update_ix = Instruction::new_with_bytes(
        program_id,
        &verita::instruction::UpdateReviewers {
            reviewers: conflicting_reviewers,
        }
        .data(),
        verita::accounts::UpdateReviewers {
            admin: admin.pubkey(),
            config,
        }
        .to_account_metas(None),
    );

    assert!(
        !execute(&mut svm, conflicting_update_ix, &admin),
        "Pending administrator was incorrectly added as a reviewer"
    );

    println!("Pending administrator/reviewer conflict correctly rejected!");

    // 7. Reject acceptance by an unauthorized wallet.
    let unauthorized_accept_ix = Instruction::new_with_bytes(
        program_id,
        &verita::instruction::AcceptAdmin {}.data(),
        verita::accounts::AcceptAdmin {
            new_admin: attacker.pubkey(),
            config,
        }
        .to_account_metas(None),
    );

    assert!(
        !execute(&mut svm, unauthorized_accept_ix, &attacker),
        "Unauthorized administrator acceptance was allowed"
    );

    println!("Unauthorized administrator acceptance correctly rejected!");

    // 8. Allow the nominated administrator to accept.
    let accept_ix = Instruction::new_with_bytes(
        program_id,
        &verita::instruction::AcceptAdmin {}.data(),
        verita::accounts::AcceptAdmin {
            new_admin: new_admin.pubkey(),
            config,
        }
        .to_account_metas(None),
    );

    assert!(
        execute(&mut svm, accept_ix, &new_admin),
        "Administrator acceptance failed"
    );

    println!("New administrator successfully accepted the role!");

    // 9. Verify the updated configuration.
    let config_account = svm.get_account(&config).unwrap();
    let mut data: &[u8] = &config_account.data;

    let config_state = verita::state::PlatformConfig::try_deserialize(&mut data).unwrap();

    assert_eq!(config_state.admin, new_admin.pubkey());
    assert_eq!(config_state.reviewers, updated_reviewers);
    assert_eq!(config_state.pending_admin, None);

    println!("New administrator and reviewer addresses verified!");
    println!("Pending administrator cleared successfully!");

    // 10. Reject the former administrator's attempt to update reviewers.
    let former_admin_ix = Instruction::new_with_bytes(
        program_id,
        &verita::instruction::UpdateReviewers { reviewers }.data(),
        verita::accounts::UpdateReviewers {
            admin: admin.pubkey(),
            config,
        }
        .to_account_metas(None),
    );

    assert!(
        !execute(&mut svm, former_admin_ix, &admin),
        "Former administrator retained administrative access"
    );

    println!("Former administrator access correctly rejected!");

    // 11. Reject another acceptance without a pending nomination.
    let repeated_accept_ix = Instruction::new_with_bytes(
        program_id,
        &verita::instruction::AcceptAdmin {}.data(),
        verita::accounts::AcceptAdmin {
            new_admin: new_admin.pubkey(),
            config,
        }
        .to_account_metas(None),
    );

    assert!(
        !execute(&mut svm, repeated_accept_ix, &new_admin),
        "Administrator acceptance without a pending nomination was allowed"
    );

    println!("Acceptance without a pending nomination correctly rejected!");

    println!("All administrator management tests passed!");
}
