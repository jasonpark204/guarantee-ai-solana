// 웹 화면의 직접 인코딩과 대조하기 위한 기준 바이트를 출력한다.
use anchor_lang::prelude::*;
use anchor_lang::{AccountSerialize, InstructionData};
use ::contract_vault::{Category, CategoryInput, Payee, Segment, Vault, VaultState, MAX_CATEGORIES};

fn hex(b: &[u8]) -> String { b.iter().map(|x| format!("{:02x}", x)).collect() }
fn fixed<const N: usize>(s: &str) -> [u8; N] { let mut o = [0u8; N]; let b = s.as_bytes(); o[..b.len()].copy_from_slice(b); o }

#[test]
fn print_fixtures() {
    let cats = vec![
        CategoryInput { name: fixed::<16>("후판"), limit: 6_000_000_000, evidence_required: true },
        CategoryInput { name: fixed::<16>("기자재"), limit: 8_000_000_000, evidence_required: true },
        CategoryInput { name: fixed::<16>("노무비"), limit: 4_000_000_000, evidence_required: false },
    ];
    let cv = ::contract_vault::instruction::CreateVault { vault_id: 1763430000000, contract_hash: [0xab; 32], total_budget: 20_000_000_000, start_ts: 1763343600, end_ts: 1778895600, categories: cats };
    println!("IX create_vault {}", hex(&cv.data()));
    println!("IX fund {}", hex(&::contract_vault::instruction::Fund { amount: 20_000_000_000 }.data()));
    println!("IX register_payee {}", hex(&::contract_vault::instruction::RegisterPayee { label: fixed::<24>("미음기자재(가상)") }.data()));
    println!("IX approve_kyc {}", hex(&::contract_vault::instruction::ApproveKyc {}.data()));
    println!("IX request_payment {}", hex(&::contract_vault::instruction::RequestPayment { category: 1, amount: 2_500_000_000, evidence_ref: [0x5a; 32] }.data()));
    println!("IX set_state {}", hex(&::contract_vault::instruction::SetState { new_state: VaultState::Hold }.data()));
    println!("IX flag_anomaly {}", hex(&::contract_vault::instruction::FlagAnomaly {}.data()));

    let pk = |n: u8| Pubkey::new_from_array([n; 32]);
    let mut categories = [Category::default(); MAX_CATEGORIES];
    categories[0] = Category { name: fixed::<16>("후판"), limit: 6_000_000_000, spent: 4_000_000_000, evidence_required: true };
    categories[1] = Category { name: fixed::<16>("기자재"), limit: 8_000_000_000, spent: 4_500_000_000, evidence_required: true };
    categories[2] = Category { name: fixed::<16>("노무비"), limit: 4_000_000_000, spent: 1_500_000_000, evidence_required: false };
    let v = Vault { owner: pk(1), contractor: pk(2), operator: pk(3), mint: pk(4), vault_id: 77, contract_hash: [9; 32], total_budget: 20_000_000_000, funded: 20_000_000_000, executed: 10_000_000_000, controlled: 8_000_000_000, start_ts: -5, end_ts: 1778895600, state: VaultState::Locked, category_count: 3, categories, segment_count: 14, rejected_count: 5, bump: 254, token_bump: 253 };
    let mut b = Vec::new(); v.try_serialize(&mut b).unwrap();
    println!("ACC vault {}", hex(&b));
    let s = Segment { vault: pk(5), index: 5, payee: pk(6), category: 1, amount: 2_000_000_000, evidence_ref: [0x33; 32], ts: 1763430123, executed: true, reason: 0, coef_bps: 5000, contribution: 1_000_000_000, bump: 250 };
    let mut b = Vec::new(); s.try_serialize(&mut b).unwrap();
    println!("ACC segment {}", hex(&b));
    let p = Payee { vault: pk(7), wallet: pk(8), label: fixed::<24>("명지상사(가상)"), kyc_verified: false, bump: 249 };
    let mut b = Vec::new(); p.try_serialize(&mut b).unwrap();
    println!("ACC payee {}", hex(&b));
}
