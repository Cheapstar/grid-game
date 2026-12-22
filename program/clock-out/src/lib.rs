#![allow(unexpected_cfgs)]
use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::AssociatedToken,
    token::{self, Mint, Token, TokenAccount, TransferChecked},
};
use ephemeral_rollups_sdk::{
    anchor::{commit, delegate, ephemeral},
    cpi::DelegateConfig,
    ephem::MagicIntentBundleBuilder,
};
include!(concat!(env!("OUT_DIR"), "/identity.rs"));

const VALIDATOR: Pubkey = pubkey!("MUS3hc9TCw4cGC12vHNoYcCGzJG1txjgQLZWVoeNHNd");
const STAKE: u64 = 10;
const OPEN: u8 = 0;
const FUNDED: u8 = 1;
const REFUNDING: u8 = 2;
const REFUNDED: u8 = 3;
const PAID: u8 = 4;
const WAITING: u8 = 0;
const PLAYING: u8 = 1;
const TERMINAL: u8 = 2;
const DRAW: u8 = 3;
const VOID: u8 = 4;
const REGULATION: u32 = 5400;
const LIMIT: u32 = 6600;

#[ephemeral]
#[program]
pub mod clock_out {
    use super::*;
    pub fn initialize(ctx: Context<Initialize>, referee: Pubkey) -> Result<()> {
        require!(
            referee.is_on_curve() && referee != Pubkey::default(),
            Fault::Identity
        );
        ctx.accounts.config.set_inner(Config {
            mint: ctx.accounts.mint.key(),
            referee,
            version: 1,
        });
        Ok(())
    }
    pub fn create_and_lock(ctx: Context<Create>, nonce: [u8; 16]) -> Result<()> {
        let a = ctx.accounts;
        let key = a.escrow.key();
        a.escrow.set_inner(Escrow {
            host: a.host.key(),
            guest: Pubkey::default(),
            mint: a.config.mint,
            referee: a.config.referee,
            vault: a.vault.key(),
            duel: Pubkey::find_program_address(&[b"duel", key.as_ref()], &ID).0,
            nonce,
            stake: STAKE,
            join_until: Clock::get()?
                .unix_timestamp
                .checked_add(120)
                .ok_or(Fault::Math)?,
            deadline: 0,
            version: a.config.version,
            state: OPEN,
            refunds: 0,
            outcome: 0,
            delegated: false,
            score: [0; 2],
        });
        transfer(
            &a.source,
            &a.vault,
            &a.mint,
            a.host.to_account_info(),
            STAKE,
            &[],
        )
    }
    pub fn join_and_lock(ctx: Context<Join>) -> Result<()> {
        let a = ctx.accounts;
        let now = Clock::get()?.unix_timestamp;
        let e = &mut a.escrow;
        require!(
            e.state == OPEN && now < e.join_until && a.guest.key() != e.host,
            Fault::Closed
        );
        e.guest = a.guest.key();
        e.state = FUNDED;
        e.deadline = now.checked_add(600).ok_or(Fault::Math)?;
        a.duel.set_inner(Duel {
            escrow: e.key(),
            host: e.host,
            guest: e.guest,
            referee: e.referee,
            version: e.version,
            phase: WAITING,
            seq: 0,
            tick: 0,
            score: [0; 2],
            outcome: 0,
            armed: false,
        });
        transfer(
            &a.source,
            &a.vault,
            &a.mint,
            a.guest.to_account_info(),
            e.stake,
            &[],
        )
    }
    pub fn cancel_open(ctx: Context<Pay>) -> Result<()> {
        require_keys_eq!(
            ctx.accounts.payer.key(),
            ctx.accounts.escrow.host,
            Fault::Identity
        );
        ctx.accounts.close_open()
    }
    pub fn expire_open(ctx: Context<Pay>) -> Result<()> {
        require!(
            Clock::get()?.unix_timestamp >= ctx.accounts.escrow.join_until,
            Fault::Deadline
        );
        ctx.accounts.close_open()
    }
    pub fn delegate_duel(ctx: Context<DelegateDuel>) -> Result<()> {
        let a = ctx.accounts;
        let key = a.escrow.key();
        require!(
            a.escrow.state == FUNDED
                && !a.escrow.delegated
                && Clock::get()?.unix_timestamp < a.escrow.deadline,
            Fault::Closed
        );
        {
            let mut bytes = a.duel.try_borrow_mut_data()?;
            let mut d = Duel::try_deserialize(&mut &bytes[..])?;
            a.escrow.bind(key, &d)?;
            require!(d.phase == WAITING && !d.armed, Fault::Phase);
            d.armed = true;
            d.try_serialize(&mut &mut bytes[..])?;
        }
        a.escrow.delegated = true;
        a.delegate_duel(
            &a.payer,
            &[b"duel", key.as_ref()],
            DelegateConfig {
                validator: Some(VALIDATOR),
                ..Default::default()
            },
        )?;
        Ok(())
    }
    pub fn start(ctx: Context<Report>, seq: u32) -> Result<()> {
        let d = &mut ctx.accounts.duel;
        require!(
            d.armed && d.phase == WAITING && seq == 1 && d.seq == 0,
            Fault::Phase
        );
        d.seq = seq;
        d.phase = PLAYING;
        Ok(())
    }
    // Bits denote victims. Both KOs in one tick must be reported together.
    pub fn report_kos(ctx: Context<Report>, seq: u32, tick: u32, victims: u8) -> Result<()> {
        let d = &mut ctx.accounts.duel;
        d.next(seq, tick)?;
        require!((1..=3).contains(&victims), Fault::Victims);
        for i in 0..2 {
            d.score[i] = d.score[i]
                .checked_add((victims >> (1 - i)) & 1)
                .ok_or(Fault::Math)?;
        }
        if d.score[0] >= 3 || d.score[1] >= 3 || tick >= REGULATION {
            d.compare();
        }
        Ok(())
    }
    // reason 0 = clock, 1/2 = disconnected seat + 1, 3 = infrastructure void.
    pub fn finish(ctx: Context<Report>, seq: u32, tick: u32, reason: u8) -> Result<()> {
        let d = &mut ctx.accounts.duel;
        d.next(seq, tick)?;
        match reason {
            0 => {
                require!(tick >= REGULATION, Fault::Deadline);
                d.compare();
                require!(d.phase == TERMINAL, Fault::Deadline);
            }
            1 | 2 => d.end(3 - reason),
            3 => d.end(VOID),
            _ => return err!(Fault::Identity),
        }
        Ok(())
    }
    pub fn return_duel(ctx: Context<ReturnDuel>) -> Result<()> {
        let a = ctx.accounts;
        require!(a.duel.phase == TERMINAL && a.duel.armed, Fault::Phase);
        MagicIntentBundleBuilder::new(
            a.payer.to_account_info(),
            a.magic_context.to_account_info(),
            a.magic_program.to_account_info(),
        )
        .commit_and_undelegate(&[a.duel.to_account_info()])
        .build_and_invoke()?;
        Ok(())
    }
    pub fn resolve(ctx: Context<Pay>) -> Result<()> {
        let a = ctx.accounts;
        let d = a.duel.as_ref().ok_or(Fault::Identity)?;
        let e = &mut a.escrow;
        require!(
            e.state == FUNDED && e.delegated && Clock::get()?.unix_timestamp < e.deadline,
            Fault::Deadline
        );
        require_keys_eq!(e.duel, d.key(), Fault::Identity);
        e.bind(e.key(), d)?;
        require!(d.phase == TERMINAL && d.armed, Fault::Phase);
        e.outcome = d.outcome;
        e.score = d.score;
        match d.outcome {
            DRAW | VOID => {
                e.state = REFUNDING;
                Ok(())
            }
            1 | 2 => {
                let amount = e.stake.checked_mul(2).ok_or(Fault::Math)?;
                e.state = PAID;
                a.send(d.outcome - 1, amount)
            }
            _ => err!(Fault::Phase),
        }
    }
    pub fn expire_funded(ctx: Context<Expire>) -> Result<()> {
        let e = &mut ctx.accounts.escrow;
        require!(
            e.state == FUNDED && Clock::get()?.unix_timestamp >= e.deadline,
            Fault::Deadline
        );
        e.state = REFUNDING;
        e.outcome = VOID;
        Ok(())
    }
    pub fn refund_seat(ctx: Context<Pay>, seat: u8) -> Result<()> {
        let a = ctx.accounts;
        let e = &mut a.escrow;
        require!(
            seat < 2 && e.state == REFUNDING && (e.refunds & (1 << seat)) == 0,
            Fault::Closed
        );
        e.refunds |= 1 << seat;
        if e.refunds == 3 {
            e.state = REFUNDED;
        }
        let stake = e.stake;
        a.send(seat, stake)
    }
}

fn transfer<'info>(
    from: &Account<'info, TokenAccount>,
    to: &Account<'info, TokenAccount>,
    mint: &Account<'info, Mint>,
    authority: AccountInfo<'info>,
    amount: u64,
    seeds: &[&[&[u8]]],
) -> Result<()> {
    let accounts = TransferChecked {
        from: from.to_account_info(),
        to: to.to_account_info(),
        mint: mint.to_account_info(),
        authority,
    };
    token::transfer_checked(
        CpiContext::new_with_signer(token::ID, accounts, seeds),
        amount,
        0,
    )
}

#[account]
#[derive(InitSpace)]
pub struct Config {
    pub mint: Pubkey,
    pub referee: Pubkey,
    pub version: u16,
}
#[account]
#[derive(InitSpace)]
pub struct Escrow {
    pub host: Pubkey,
    pub guest: Pubkey,
    pub mint: Pubkey,
    pub referee: Pubkey,
    pub vault: Pubkey,
    pub duel: Pubkey,
    pub nonce: [u8; 16],
    pub stake: u64,
    pub join_until: i64,
    pub deadline: i64,
    pub version: u16,
    pub state: u8,
    pub refunds: u8,
    pub outcome: u8,
    pub delegated: bool,
    pub score: [u8; 2],
}
impl Escrow {
    fn bind(&self, key: Pubkey, d: &Duel) -> Result<()> {
        require!(
            d.escrow == key
                && d.host == self.host
                && d.guest == self.guest
                && d.referee == self.referee
                && d.version == self.version,
            Fault::Identity
        );
        Ok(())
    }
}
#[account]
#[derive(InitSpace, Default)]
pub struct Duel {
    pub escrow: Pubkey,
    pub host: Pubkey,
    pub guest: Pubkey,
    pub referee: Pubkey,
    pub version: u16,
    pub phase: u8,
    pub seq: u32,
    pub tick: u32,
    pub score: [u8; 2],
    pub outcome: u8,
    pub armed: bool,
}
impl Duel {
    fn next(&mut self, seq: u32, tick: u32) -> Result<()> {
        require!(
            self.armed && self.phase == PLAYING && self.outcome == 0,
            Fault::Phase
        );
        require!(
            self.seq.checked_add(1) == Some(seq) && tick > self.tick && tick <= LIMIT,
            Fault::Order
        );
        require!(
            tick <= REGULATION || self.score[0] == self.score[1],
            Fault::Deadline
        );
        self.seq = seq;
        self.tick = tick;
        Ok(())
    }
    fn end(&mut self, result: u8) {
        self.outcome = result;
        self.phase = TERMINAL;
    }
    fn compare(&mut self) {
        if self.score[0] != self.score[1] {
            self.end(if self.score[0] > self.score[1] { 1 } else { 2 });
        } else if self.tick == LIMIT {
            self.end(DRAW);
        }
    }
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(mut,address=ADMIN)]
    pub admin: Signer<'info>,
    #[account(constraint=mint.decimals==0 && mint.freeze_authority.is_none())]
    pub mint: Account<'info, Mint>,
    #[account(init,payer=admin,space=8+Config::INIT_SPACE,seeds=[b"config"],bump)]
    pub config: Account<'info, Config>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(nonce:[u8;16])]
pub struct Create<'info> {
    #[account(mut)]
    pub host: Signer<'info>,
    #[account(seeds=[b"config"],bump,has_one=mint)]
    pub config: Account<'info, Config>,
    #[account(constraint=mint.decimals==0)]
    pub mint: Account<'info, Mint>,
    #[account(init,payer=host,space=8+Escrow::INIT_SPACE,seeds=[b"escrow",host.key().as_ref(),&nonce],bump)]
    pub escrow: Box<Account<'info, Escrow>>,
    #[account(init_if_needed,payer=host,associated_token::mint=mint,associated_token::authority=escrow)]
    pub vault: Box<Account<'info, TokenAccount>>,
    #[account(mut,associated_token::mint=mint,associated_token::authority=host)]
    pub source: Box<Account<'info, TokenAccount>>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Join<'info> {
    #[account(mut)]
    pub guest: Signer<'info>,
    #[account(mut,seeds=[b"escrow",escrow.host.as_ref(),&escrow.nonce],bump,has_one=mint,has_one=vault,has_one=duel)]
    pub escrow: Box<Account<'info, Escrow>>,
    #[account(constraint=mint.decimals==0)]
    pub mint: Account<'info, Mint>,
    #[account(mut,associated_token::mint=mint,associated_token::authority=escrow)]
    pub vault: Box<Account<'info, TokenAccount>>,
    #[account(mut,associated_token::mint=mint,associated_token::authority=guest)]
    pub source: Box<Account<'info, TokenAccount>>,
    #[account(init,payer=guest,space=8+Duel::INIT_SPACE,seeds=[b"duel",escrow.key().as_ref()],bump)]
    pub duel: Box<Account<'info, Duel>>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Pay<'info> {
    pub payer: Signer<'info>,
    #[account(mut,seeds=[b"escrow",escrow.host.as_ref(),&escrow.nonce],bump,has_one=mint,has_one=vault)]
    pub escrow: Account<'info, Escrow>,
    #[account(constraint=mint.decimals==0)]
    pub mint: Account<'info, Mint>,
    #[account(mut,associated_token::mint=mint,associated_token::authority=escrow)]
    pub vault: Account<'info, TokenAccount>,
    #[account(mut,token::mint=mint)]
    pub destination: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub duel: Option<Account<'info, Duel>>,
}
impl Pay<'_> {
    fn close_open(&mut self) -> Result<()> {
        require!(self.escrow.state == OPEN, Fault::Closed);
        self.escrow.state = REFUNDED;
        self.escrow.refunds = 1;
        self.escrow.outcome = VOID;
        self.send(0, self.escrow.stake)
    }
    fn send(&self, seat: u8, amount: u64) -> Result<()> {
        let e = &self.escrow;
        let wallet = if seat == 0 { e.host } else { e.guest };
        require_keys_eq!(self.destination.owner, wallet, Fault::Identity);
        require_keys_eq!(
            self.destination.key(),
            anchor_spl::associated_token::get_associated_token_address(&wallet, &e.mint),
            Fault::Identity
        );
        let bump = Pubkey::find_program_address(&[b"escrow", e.host.as_ref(), &e.nonce], &ID).1;
        transfer(
            &self.vault,
            &self.destination,
            &self.mint,
            e.to_account_info(),
            amount,
            &[&[b"escrow", e.host.as_ref(), &e.nonce, &[bump]]],
        )
    }
}
#[derive(Accounts)]
pub struct Expire<'info> {
    pub payer: Signer<'info>,
    #[account(mut,seeds=[b"escrow",escrow.host.as_ref(),&escrow.nonce],bump)]
    pub escrow: Account<'info, Escrow>,
}
#[delegate]
#[derive(Accounts)]
pub struct DelegateDuel<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(mut,seeds=[b"escrow",escrow.host.as_ref(),&escrow.nonce],bump,has_one=duel)]
    pub escrow: Account<'info, Escrow>,
    /// CHECK: checked owner, seeds, discriminator and immutable fields before CPI.
    #[account(mut,del,owner=ID,seeds=[b"duel",escrow.key().as_ref()],bump)]
    pub duel: UncheckedAccount<'info>,
}
#[derive(Accounts)]
pub struct Report<'info> {
    pub referee: Signer<'info>,
    #[account(mut,seeds=[b"duel",duel.escrow.as_ref()],bump,has_one=referee)]
    pub duel: Account<'info, Duel>,
    pub magic_program: Program<'info, MagicProgram>,
}
#[commit]
#[derive(Accounts)]
pub struct ReturnDuel<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(mut,seeds=[b"duel",duel.escrow.as_ref()],bump)]
    pub duel: Account<'info, Duel>,
}
#[error_code]
pub enum Fault {
    Identity,
    Closed,
    Deadline,
    Order,
    Phase,
    Victims,
    Math,
}
