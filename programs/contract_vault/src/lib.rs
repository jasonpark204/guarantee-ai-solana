//! 계약별 선금 금고 (Contract Vault)
//!
//! 계약 하나마다 금고를 하나 만들고, 그 금고에 예치된 선금은
//! 금고 파라미터(총 예산, 허용 카테고리, 카테고리별 한도, 집행기간)와
//! 화이트리스트(KYC를 마친 협력사 지갑)를 모두 만족하는 지급만 내보낸다.
//! 하나라도 어긋나면 지급하지 않고 거절 기록만 남긴다.
//!
//! 지급 한 건마다 지급구간(Segment) 기록을 만들고, 통제계수를 매겨
//! 「총 예산 − 통제범위 내 금액」을 위험노출액으로 바로 읽을 수 있게 한다.
//!
//! 등록특허 제10-3048854호(프로젝트 자금의 스마트 컨트랙트 기반 집행 관리 시스템)의
//! 실시 데모이다. 상업적 실시에는 권리자의 허락이 필요하다.

use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};

declare_id!("3Xt2VczMskvymWUzv8qMGfoQ1mERn6PFNN1FAutFA4Ug");

pub const MAX_CATEGORIES: usize = 6;
pub const CAT_NAME_LEN: usize = 16;
pub const LABEL_LEN: usize = 24;
/// 통제계수는 만분율로 둔다. 10000 = 완전통제(1), 0 = 통제불가(0)
pub const BPS: u16 = 10_000;
/// 이상신호가 검출된 지급구간의 부분통제값(0.5)
pub const PARTIAL_BPS: u16 = 5_000;

/// 판정 사유 코드. 0이면 지급, 그 밖에는 거절.
pub mod reason {
    pub const OK: u8 = 0;
    /// 금고가 활성상태가 아님(보류 또는 잠금)
    pub const NOT_ACTIVE: u8 = 1;
    /// 집행기간 밖
    pub const OUT_OF_PERIOD: u8 = 2;
    /// 화이트리스트에 없거나 KYC 미완료
    pub const NOT_WHITELISTED: u8 = 3;
    /// 허용되지 않은 카테고리
    pub const CATEGORY_NOT_ALLOWED: u8 = 4;
    /// 카테고리 한도 초과
    pub const OVER_CATEGORY_LIMIT: u8 = 5;
    /// 증빙이 필요한 카테고리인데 오프체인 증빙 참조값이 없음
    pub const EVIDENCE_MISSING: u8 = 6;
    /// 금고 잔액 부족
    pub const INSUFFICIENT_FUNDS: u8 = 7;
}

#[program]
pub mod contract_vault {
    use super::*;

    /// 계약서에서 뽑은 금고 파라미터로 금고를 만든다(발주자).
    pub fn create_vault(
        ctx: Context<CreateVault>,
        vault_id: u64,
        contract_hash: [u8; 32],
        total_budget: u64,
        start_ts: i64,
        end_ts: i64,
        categories: Vec<CategoryInput>,
    ) -> Result<()> {
        require!(total_budget > 0, VaultError::ZeroAmount);
        require!(end_ts > start_ts, VaultError::BadPeriod);
        require!(
            !categories.is_empty() && categories.len() <= MAX_CATEGORIES,
            VaultError::BadCategories
        );
        let mut limit_sum: u64 = 0;
        for c in categories.iter() {
            limit_sum = limit_sum.checked_add(c.limit).ok_or(VaultError::Overflow)?;
        }
        require!(limit_sum <= total_budget, VaultError::BadCategories);

        let vault = &mut ctx.accounts.vault;
        vault.owner = ctx.accounts.owner.key();
        vault.contractor = ctx.accounts.contractor.key();
        vault.operator = ctx.accounts.operator.key();
        vault.mint = ctx.accounts.mint.key();
        vault.vault_id = vault_id;
        vault.contract_hash = contract_hash;
        vault.total_budget = total_budget;
        vault.funded = 0;
        vault.executed = 0;
        vault.controlled = 0;
        vault.start_ts = start_ts;
        vault.end_ts = end_ts;
        vault.state = VaultState::Active;
        vault.category_count = categories.len() as u8;
        let mut cats = [Category::default(); MAX_CATEGORIES];
        for (i, c) in categories.iter().enumerate() {
            cats[i] = Category {
                name: c.name,
                limit: c.limit,
                spent: 0,
                evidence_required: c.evidence_required,
            };
        }
        vault.categories = cats;
        vault.segment_count = 0;
        vault.rejected_count = 0;
        vault.bump = ctx.bumps.vault;
        vault.token_bump = ctx.bumps.vault_token;

        emit!(VaultCreated {
            vault: vault.key(),
            owner: vault.owner,
            contractor: vault.contractor,
            total_budget,
            contract_hash,
        });
        Ok(())
    }

    /// 발주자가 선금을 금고 주소로 예치한다.
    pub fn fund(ctx: Context<Fund>, amount: u64) -> Result<()> {
        require!(amount > 0, VaultError::ZeroAmount);
        let funded = ctx
            .accounts
            .vault
            .funded
            .checked_add(amount)
            .ok_or(VaultError::Overflow)?;
        require!(
            funded <= ctx.accounts.vault.total_budget,
            VaultError::OverBudget
        );
        token::transfer(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.owner_token.to_account_info(),
                    to: ctx.accounts.vault_token.to_account_info(),
                    authority: ctx.accounts.owner.to_account_info(),
                },
            ),
            amount,
        )?;
        let vault = &mut ctx.accounts.vault;
        vault.funded = funded;
        emit!(Funded {
            vault: vault.key(),
            amount,
            funded,
        });
        Ok(())
    }

    /// 수주자가 지급대상 후보(협력사 지갑)를 등록한다. KYC 전에는 화이트리스트가 아니다.
    pub fn register_payee(ctx: Context<RegisterPayee>, label: [u8; LABEL_LEN]) -> Result<()> {
        require!(
            ctx.accounts.vault.state != VaultState::Locked,
            VaultError::VaultLocked
        );
        let payee = &mut ctx.accounts.payee;
        payee.vault = ctx.accounts.vault.key();
        payee.wallet = ctx.accounts.wallet.key();
        payee.label = label;
        payee.kyc_verified = false;
        payee.bump = ctx.bumps.payee;
        Ok(())
    }

    /// 운영자(통합관리서버)가 KYC를 마친 협력사를 화이트리스트에 올린다.
    pub fn approve_kyc(ctx: Context<ApproveKyc>) -> Result<()> {
        let payee = &mut ctx.accounts.payee;
        payee.kyc_verified = true;
        emit!(PayeeWhitelisted {
            vault: payee.vault,
            wallet: payee.wallet,
        });
        Ok(())
    }

    /// 수주자의 지급 요청. 금고조건을 모두 만족하면 지급하고,
    /// 하나라도 어긋나면 지급하지 않고 거절 사유를 지급구간 기록에 남긴다.
    pub fn request_payment(
        ctx: Context<RequestPayment>,
        category: u8,
        amount: u64,
        evidence_ref: [u8; 32],
    ) -> Result<()> {
        require!(amount > 0, VaultError::ZeroAmount);
        let now = Clock::get()?.unix_timestamp;
        let vault_key = ctx.accounts.vault.key();
        let wallet_key = ctx.accounts.wallet.key();

        // 화이트리스트 확인: 기록이 없거나 KYC 전이면 미등록으로 판정한다.
        let payee_ok = {
            let info = ctx.accounts.payee.to_account_info();
            if info.owner != &crate::ID || info.data_is_empty() {
                false
            } else {
                let data = info.try_borrow_data()?;
                match Payee::try_deserialize(&mut &data[..]) {
                    Ok(p) => p.kyc_verified && p.vault == vault_key && p.wallet == wallet_key,
                    Err(_) => false,
                }
            }
        };

        let code = {
            let v = &ctx.accounts.vault;
            evaluate(&PaymentCheck {
                state: v.state,
                now,
                start_ts: v.start_ts,
                end_ts: v.end_ts,
                payee_ok,
                categories: &v.categories,
                category_count: v.category_count,
                category,
                amount,
                evidence_ref: &evidence_ref,
                balance: ctx.accounts.vault_token.amount,
            })
        };
        let ok = code == reason::OK;

        if ok {
            let owner = ctx.accounts.vault.owner;
            let id_bytes = ctx.accounts.vault.vault_id.to_le_bytes();
            let bump = [ctx.accounts.vault.bump];
            let seeds: &[&[u8]] = &[b"vault", owner.as_ref(), &id_bytes, &bump];
            token::transfer(
                CpiContext::new_with_signer(
                    ctx.accounts.token_program.to_account_info(),
                    Transfer {
                        from: ctx.accounts.vault_token.to_account_info(),
                        to: ctx.accounts.payee_token.to_account_info(),
                        authority: ctx.accounts.vault.to_account_info(),
                    },
                    &[seeds],
                ),
                amount,
            )?;
        }

        let vault = &mut ctx.accounts.vault;
        let index = vault.segment_count;
        let contrib = if ok { contribution(amount, BPS) } else { 0 };
        if ok {
            let c = &mut vault.categories[category as usize];
            c.spent = c.spent.checked_add(amount).ok_or(VaultError::Overflow)?;
            vault.executed = vault
                .executed
                .checked_add(amount)
                .ok_or(VaultError::Overflow)?;
            vault.controlled = vault
                .controlled
                .checked_add(contrib)
                .ok_or(VaultError::Overflow)?;
        } else {
            vault.rejected_count = vault.rejected_count.saturating_add(1);
        }
        vault.segment_count = index.checked_add(1).ok_or(VaultError::Overflow)?;

        let seg = &mut ctx.accounts.segment;
        seg.vault = vault_key;
        seg.index = index;
        seg.payee = wallet_key;
        seg.category = category;
        seg.amount = amount;
        seg.evidence_ref = evidence_ref;
        seg.ts = now;
        seg.executed = ok;
        seg.reason = code;
        seg.coef_bps = if ok { BPS } else { 0 };
        seg.contribution = contrib;
        seg.bump = ctx.bumps.segment;

        emit!(PaymentDecided {
            vault: vault_key,
            index,
            payee: wallet_key,
            category,
            amount,
            executed: ok,
            reason: code,
            evidence_ref,
            exposure: exposure(vault.total_budget, vault.controlled),
        });
        Ok(())
    }

    /// 운영자가 금고 상태를 바꾼다. 잠금은 되돌릴 수 없다.
    /// 보류·잠금의 근거가 된 지급구간을 함께 넘기면 그 구간은 통제범위를 이탈한 것으로 보아 통제계수를 0으로 한다.
    pub fn set_state(ctx: Context<SetState>, new_state: VaultState) -> Result<()> {
        let vault = &mut ctx.accounts.vault;
        require!(vault.state != VaultState::Locked, VaultError::VaultLocked);
        require!(new_state != vault.state, VaultError::SameState);
        if let Some(seg) = ctx.accounts.segment.as_mut() {
            require!(new_state != VaultState::Active, VaultError::BadTransition);
            if seg.executed && seg.coef_bps > 0 {
                vault.controlled = vault
                    .controlled
                    .checked_sub(seg.contribution)
                    .ok_or(VaultError::Overflow)?;
                seg.contribution = 0;
                seg.coef_bps = 0;
            }
        }
        let from = vault.state;
        vault.state = new_state;
        emit!(StateChanged {
            vault: vault.key(),
            from,
            to: new_state,
            exposure: exposure(vault.total_budget, vault.controlled),
        });
        Ok(())
    }

    /// 운영자가 이상신호가 검출된 지급구간의 통제계수를 부분통제값(0.5)으로 낮춘다.
    pub fn flag_anomaly(ctx: Context<FlagAnomaly>) -> Result<()> {
        let vault = &mut ctx.accounts.vault;
        let seg = &mut ctx.accounts.segment;
        require!(seg.executed && seg.coef_bps == BPS, VaultError::NotFlaggable);
        let new_contrib = contribution(seg.amount, PARTIAL_BPS);
        vault.controlled = vault
            .controlled
            .checked_sub(seg.contribution)
            .ok_or(VaultError::Overflow)?
            .checked_add(new_contrib)
            .ok_or(VaultError::Overflow)?;
        seg.contribution = new_contrib;
        seg.coef_bps = PARTIAL_BPS;
        emit!(AnomalyFlagged {
            vault: vault.key(),
            index: seg.index,
            exposure: exposure(vault.total_budget, vault.controlled),
        });
        Ok(())
    }
}

// ───────────────────────── 판정 로직(순수 함수) ─────────────────────────

pub struct PaymentCheck<'a> {
    pub state: VaultState,
    pub now: i64,
    pub start_ts: i64,
    pub end_ts: i64,
    pub payee_ok: bool,
    pub categories: &'a [Category; MAX_CATEGORIES],
    pub category_count: u8,
    pub category: u8,
    pub amount: u64,
    pub evidence_ref: &'a [u8; 32],
    pub balance: u64,
}

/// 금고조건 검증. 어느 하나라도 어긋나면 그 사유 코드를, 모두 만족하면 0을 돌려준다.
pub fn evaluate(r: &PaymentCheck) -> u8 {
    if r.state != VaultState::Active {
        return reason::NOT_ACTIVE;
    }
    if r.now < r.start_ts || r.now > r.end_ts {
        return reason::OUT_OF_PERIOD;
    }
    if !r.payee_ok {
        return reason::NOT_WHITELISTED;
    }
    if r.category >= r.category_count || (r.category as usize) >= MAX_CATEGORIES {
        return reason::CATEGORY_NOT_ALLOWED;
    }
    let c = &r.categories[r.category as usize];
    match c.spent.checked_add(r.amount) {
        Some(s) if s <= c.limit => {}
        _ => return reason::OVER_CATEGORY_LIMIT,
    }
    if c.evidence_required && r.evidence_ref.iter().all(|b| *b == 0) {
        return reason::EVIDENCE_MISSING;
    }
    if r.balance < r.amount {
        return reason::INSUFFICIENT_FUNDS;
    }
    reason::OK
}

/// 지급구간 금액 × 통제계수(만분율)
pub fn contribution(amount: u64, coef_bps: u16) -> u64 {
    ((amount as u128) * (coef_bps as u128) / (BPS as u128)) as u64
}

/// 위험노출액 = 총 예산 − 통제범위 내 금액
pub fn exposure(total_budget: u64, controlled: u64) -> u64 {
    total_budget.saturating_sub(controlled)
}

// ───────────────────────── 계정 ─────────────────────────

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
pub enum VaultState {
    Active,
    Hold,
    Locked,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Default, Debug)]
pub struct Category {
    pub name: [u8; CAT_NAME_LEN],
    pub limit: u64,
    pub spent: u64,
    pub evidence_required: bool,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug)]
pub struct CategoryInput {
    pub name: [u8; CAT_NAME_LEN],
    pub limit: u64,
    pub evidence_required: bool,
}

#[account]
pub struct Vault {
    pub owner: Pubkey,
    pub contractor: Pubkey,
    pub operator: Pubkey,
    pub mint: Pubkey,
    pub vault_id: u64,
    pub contract_hash: [u8; 32],
    pub total_budget: u64,
    pub funded: u64,
    pub executed: u64,
    pub controlled: u64,
    pub start_ts: i64,
    pub end_ts: i64,
    pub state: VaultState,
    pub category_count: u8,
    pub categories: [Category; MAX_CATEGORIES],
    pub segment_count: u32,
    pub rejected_count: u32,
    pub bump: u8,
    pub token_bump: u8,
}

impl Vault {
    pub const SIZE: usize = 32 * 4 // owner, contractor, operator, mint
        + 8 // vault_id
        + 32 // contract_hash
        + 8 * 4 // total_budget, funded, executed, controlled
        + 8 * 2 // start_ts, end_ts
        + 1 // state
        + 1 // category_count
        + (CAT_NAME_LEN + 8 + 8 + 1) * MAX_CATEGORIES
        + 4 // segment_count
        + 4 // rejected_count
        + 1 // bump
        + 1; // token_bump
}

#[account]
pub struct Payee {
    pub vault: Pubkey,
    pub wallet: Pubkey,
    pub label: [u8; LABEL_LEN],
    pub kyc_verified: bool,
    pub bump: u8,
}

impl Payee {
    pub const SIZE: usize = 32 + 32 + LABEL_LEN + 1 + 1;
}

#[account]
pub struct Segment {
    pub vault: Pubkey,
    pub index: u32,
    pub payee: Pubkey,
    pub category: u8,
    pub amount: u64,
    pub evidence_ref: [u8; 32],
    pub ts: i64,
    pub executed: bool,
    pub reason: u8,
    pub coef_bps: u16,
    pub contribution: u64,
    pub bump: u8,
}

impl Segment {
    pub const SIZE: usize = 32 + 4 + 32 + 1 + 8 + 32 + 8 + 1 + 1 + 2 + 8 + 1;
}

// ───────────────────────── 명령별 계정 묶음 ─────────────────────────

#[derive(Accounts)]
#[instruction(vault_id: u64)]
pub struct CreateVault<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    /// CHECK: 수주자 지갑 주소. 서명은 지급 요청 때 받는다.
    pub contractor: UncheckedAccount<'info>,
    /// CHECK: 운영자(통합관리서버) 주소. KYC 승인과 상태 변경에 서명한다.
    pub operator: UncheckedAccount<'info>,
    pub mint: Account<'info, Mint>,
    #[account(
        init,
        payer = owner,
        space = 8 + Vault::SIZE,
        seeds = [b"vault", owner.key().as_ref(), &vault_id.to_le_bytes()],
        bump
    )]
    pub vault: Box<Account<'info, Vault>>,
    #[account(
        init,
        payer = owner,
        seeds = [b"vault_token", vault.key().as_ref()],
        bump,
        token::mint = mint,
        token::authority = vault
    )]
    pub vault_token: Box<Account<'info, TokenAccount>>,
    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct Fund<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(mut, has_one = owner)]
    pub vault: Box<Account<'info, Vault>>,
    #[account(
        mut,
        constraint = owner_token.mint == vault.mint @ VaultError::WrongMint,
        constraint = owner_token.owner == owner.key() @ VaultError::WrongSource
    )]
    pub owner_token: Box<Account<'info, TokenAccount>>,
    #[account(mut, seeds = [b"vault_token", vault.key().as_ref()], bump = vault.token_bump)]
    pub vault_token: Box<Account<'info, TokenAccount>>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct RegisterPayee<'info> {
    #[account(mut)]
    pub contractor: Signer<'info>,
    #[account(has_one = contractor)]
    pub vault: Box<Account<'info, Vault>>,
    /// CHECK: 협력사 지갑 주소
    pub wallet: UncheckedAccount<'info>,
    #[account(
        init,
        payer = contractor,
        space = 8 + Payee::SIZE,
        seeds = [b"payee", vault.key().as_ref(), wallet.key().as_ref()],
        bump
    )]
    pub payee: Account<'info, Payee>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ApproveKyc<'info> {
    pub operator: Signer<'info>,
    #[account(has_one = operator)]
    pub vault: Box<Account<'info, Vault>>,
    #[account(mut, has_one = vault)]
    pub payee: Account<'info, Payee>,
}

#[derive(Accounts)]
pub struct RequestPayment<'info> {
    #[account(mut)]
    pub contractor: Signer<'info>,
    #[account(mut, has_one = contractor)]
    pub vault: Box<Account<'info, Vault>>,
    #[account(mut, seeds = [b"vault_token", vault.key().as_ref()], bump = vault.token_bump)]
    pub vault_token: Box<Account<'info, TokenAccount>>,
    /// CHECK: 지급 대상 지갑 주소
    pub wallet: UncheckedAccount<'info>,
    /// CHECK: 화이트리스트 기록 주소(시드로 검증). 기록이 없으면 미등록으로 판정한다.
    #[account(seeds = [b"payee", vault.key().as_ref(), wallet.key().as_ref()], bump)]
    pub payee: UncheckedAccount<'info>,
    #[account(
        mut,
        constraint = payee_token.mint == vault.mint @ VaultError::WrongMint,
        constraint = payee_token.owner == wallet.key() @ VaultError::WrongDestination
    )]
    pub payee_token: Box<Account<'info, TokenAccount>>,
    #[account(
        init,
        payer = contractor,
        space = 8 + Segment::SIZE,
        seeds = [b"segment", vault.key().as_ref(), vault.segment_count.to_le_bytes().as_ref()],
        bump
    )]
    pub segment: Box<Account<'info, Segment>>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct SetState<'info> {
    pub operator: Signer<'info>,
    #[account(mut, has_one = operator)]
    pub vault: Box<Account<'info, Vault>>,
    #[account(mut, has_one = vault)]
    pub segment: Option<Account<'info, Segment>>,
}

#[derive(Accounts)]
pub struct FlagAnomaly<'info> {
    pub operator: Signer<'info>,
    #[account(mut, has_one = operator)]
    pub vault: Box<Account<'info, Vault>>,
    #[account(mut, has_one = vault)]
    pub segment: Account<'info, Segment>,
}

// ───────────────────────── 이벤트 ─────────────────────────

#[event]
pub struct VaultCreated {
    pub vault: Pubkey,
    pub owner: Pubkey,
    pub contractor: Pubkey,
    pub total_budget: u64,
    pub contract_hash: [u8; 32],
}

#[event]
pub struct Funded {
    pub vault: Pubkey,
    pub amount: u64,
    pub funded: u64,
}

#[event]
pub struct PayeeWhitelisted {
    pub vault: Pubkey,
    pub wallet: Pubkey,
}

#[event]
pub struct PaymentDecided {
    pub vault: Pubkey,
    pub index: u32,
    pub payee: Pubkey,
    pub category: u8,
    pub amount: u64,
    pub executed: bool,
    pub reason: u8,
    pub evidence_ref: [u8; 32],
    pub exposure: u64,
}

#[event]
pub struct StateChanged {
    pub vault: Pubkey,
    pub from: VaultState,
    pub to: VaultState,
    pub exposure: u64,
}

#[event]
pub struct AnomalyFlagged {
    pub vault: Pubkey,
    pub index: u32,
    pub exposure: u64,
}

// ───────────────────────── 오류 ─────────────────────────

#[error_code]
pub enum VaultError {
    #[msg("금액은 0보다 커야 합니다")]
    ZeroAmount,
    #[msg("집행기간이 올바르지 않습니다")]
    BadPeriod,
    #[msg("카테고리는 1~6개이고, 한도 합계는 총 예산 이하여야 합니다")]
    BadCategories,
    #[msg("총 예산을 넘는 예치입니다")]
    OverBudget,
    #[msg("금고가 잠겨 있습니다")]
    VaultLocked,
    #[msg("이미 같은 상태입니다")]
    SameState,
    #[msg("활성으로 되돌릴 때는 사유 구간을 지정할 수 없습니다")]
    BadTransition,
    #[msg("정상 집행된 구간에만 이상신호를 표시할 수 있습니다")]
    NotFlaggable,
    #[msg("금고와 다른 토큰입니다")]
    WrongMint,
    #[msg("예치 계정의 소유자가 발주자가 아닙니다")]
    WrongSource,
    #[msg("지급 계정의 소유자가 지급 대상 지갑이 아닙니다")]
    WrongDestination,
    #[msg("계산 범위를 넘었습니다")]
    Overflow,
}

// ───────────────────────── 테스트 ─────────────────────────

#[cfg(test)]
mod tests {
    use super::*;

    fn name(s: &str) -> [u8; CAT_NAME_LEN] {
        let mut out = [0u8; CAT_NAME_LEN];
        let b = s.as_bytes();
        out[..b.len().min(CAT_NAME_LEN)].copy_from_slice(&b[..b.len().min(CAT_NAME_LEN)]);
        out
    }

    fn cats() -> [Category; MAX_CATEGORIES] {
        let mut c = [Category::default(); MAX_CATEGORIES];
        // 억원 단위를 원으로: 1억원 = 100_000_000
        c[0] = Category { name: name("steel"), limit: 6_000_000_000, spent: 0, evidence_required: true };
        c[1] = Category { name: name("equipment"), limit: 8_000_000_000, spent: 0, evidence_required: true };
        c[2] = Category { name: name("labor"), limit: 4_000_000_000, spent: 0, evidence_required: false };
        c
    }

    fn base<'a>(c: &'a [Category; MAX_CATEGORIES], ev: &'a [u8; 32]) -> PaymentCheck<'a> {
        PaymentCheck {
            state: VaultState::Active,
            now: 1_000,
            start_ts: 0,
            end_ts: 10_000,
            payee_ok: true,
            categories: c,
            category_count: 3,
            category: 0,
            amount: 500_000_000,
            evidence_ref: ev,
            balance: 20_000_000_000,
        }
    }

    const EV: [u8; 32] = [7u8; 32];
    const NO_EV: [u8; 32] = [0u8; 32];

    #[test]
    fn passes_when_all_conditions_hold() {
        let c = cats();
        assert_eq!(evaluate(&base(&c, &EV)), reason::OK);
    }

    #[test]
    fn each_condition_rejects() {
        let c = cats();
        let mut r = base(&c, &EV);
        r.state = VaultState::Hold;
        assert_eq!(evaluate(&r), reason::NOT_ACTIVE);
        r.state = VaultState::Locked;
        assert_eq!(evaluate(&r), reason::NOT_ACTIVE);

        let mut r = base(&c, &EV);
        r.now = 10_001;
        assert_eq!(evaluate(&r), reason::OUT_OF_PERIOD);
        r.now = -1;
        assert_eq!(evaluate(&r), reason::OUT_OF_PERIOD);

        let mut r = base(&c, &EV);
        r.payee_ok = false;
        assert_eq!(evaluate(&r), reason::NOT_WHITELISTED);

        let mut r = base(&c, &EV);
        r.category = 3;
        assert_eq!(evaluate(&r), reason::CATEGORY_NOT_ALLOWED);
        r.category = 200;
        assert_eq!(evaluate(&r), reason::CATEGORY_NOT_ALLOWED);

        let mut r = base(&c, &EV);
        r.amount = 6_000_000_001;
        assert_eq!(evaluate(&r), reason::OVER_CATEGORY_LIMIT);

        let r = base(&c, &NO_EV);
        assert_eq!(evaluate(&r), reason::EVIDENCE_MISSING);

        let mut r = base(&c, &EV);
        r.balance = 499_999_999;
        assert_eq!(evaluate(&r), reason::INSUFFICIENT_FUNDS);
    }

    #[test]
    fn labor_needs_no_evidence() {
        let c = cats();
        let mut r = base(&c, &NO_EV);
        r.category = 2;
        assert_eq!(evaluate(&r), reason::OK);
    }

    #[test]
    fn limit_counts_spent() {
        let mut c = cats();
        c[0].spent = 5_800_000_000;
        let mut r = base(&c, &EV);
        r.amount = 200_000_000;
        assert_eq!(evaluate(&r), reason::OK);
        r.amount = 200_000_001;
        assert_eq!(evaluate(&r), reason::OVER_CATEGORY_LIMIT);
        let mut c2 = cats();
        c2[0].spent = u64::MAX;
        let r = base(&c2, &EV);
        assert_eq!(evaluate(&r), reason::OVER_CATEGORY_LIMIT);
    }

    #[test]
    fn exposure_follows_control_coefficients() {
        // 총 예산 200억원, 정상 집행 150억원(통제계수 1), 미집행 50억원(0)
        let total = 20_000_000_000u64;
        let mut controlled = contribution(15_000_000_000, BPS);
        assert_eq!(exposure(total, controlled), 5_000_000_000);
        // 그 가운데 20억원 구간에 이상신호: 부분통제값 0.5
        controlled = controlled - contribution(2_000_000_000, BPS) + contribution(2_000_000_000, PARTIAL_BPS);
        assert_eq!(exposure(total, controlled), 6_000_000_000);
        // 그 20억원 구간이 보류의 근거가 됨: 통제계수 0
        controlled -= contribution(2_000_000_000, PARTIAL_BPS);
        assert_eq!(exposure(total, controlled), 7_000_000_000);
        assert_eq!(exposure(5, 9), 0);
    }

    #[test]
    fn sizes_match_serialization() {
        let v = Vault {
            owner: Pubkey::default(),
            contractor: Pubkey::default(),
            operator: Pubkey::default(),
            mint: Pubkey::default(),
            vault_id: 1,
            contract_hash: [1; 32],
            total_budget: 2,
            funded: 3,
            executed: 4,
            controlled: 5,
            start_ts: 6,
            end_ts: 7,
            state: VaultState::Hold,
            category_count: 3,
            categories: cats(),
            segment_count: 8,
            rejected_count: 9,
            bump: 10,
            token_bump: 11,
        };
        assert_eq!(v.try_to_vec().unwrap().len(), Vault::SIZE);
        let p = Payee { vault: Pubkey::default(), wallet: Pubkey::default(), label: [0; LABEL_LEN], kyc_verified: true, bump: 1 };
        assert_eq!(p.try_to_vec().unwrap().len(), Payee::SIZE);
        let s = Segment {
            vault: Pubkey::default(), index: 1, payee: Pubkey::default(), category: 0, amount: 1,
            evidence_ref: [0; 32], ts: 0, executed: true, reason: 0, coef_bps: BPS, contribution: 1, bump: 1,
        };
        assert_eq!(s.try_to_vec().unwrap().len(), Segment::SIZE);
    }
}
