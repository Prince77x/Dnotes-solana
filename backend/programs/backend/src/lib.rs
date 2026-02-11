use anchor_lang::prelude::*;

declare_id!("3WDXPeveJyaeKZq5Gu2wmKyJPKHuiTz1HDXKrHjyonNb");

#[program]
pub mod backend {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        msg!("Greetings from: {:?}", ctx.program_id);
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
