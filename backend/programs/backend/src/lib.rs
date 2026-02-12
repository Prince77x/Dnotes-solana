use anchor_lang::prelude::*;

declare_id!("3WDXPeveJyaeKZq5Gu2wmKyJPKHuiTz1HDXKrHjyonNb");

const MAX_TITLE_LEN: usize = 80;
const MAX_CONTENT_LEN: usize = 1024;

#[program]
pub mod backend {
    use super::*;

    pub fn initialize_notebook(ctx: Context<InitializeNotebook>) -> Result<()> {
        let notebook = &mut ctx.accounts.notebook;
        notebook.owner = ctx.accounts.owner.key();
        notebook.next_note_id = 0;
        notebook.bump = ctx.bumps.notebook;
        Ok(())
    }

    pub fn create_note(
        ctx: Context<CreateNote>,
        note_id: u64,
        title: String,
        content: String,
    ) -> Result<()> {
        validate_note_fields(&title, &content)?;

        let owner_key = ctx.accounts.owner.key();
        let notebook = &mut ctx.accounts.notebook;

        if notebook.owner == Pubkey::default() {
            notebook.owner = owner_key;
            notebook.next_note_id = 0;
            notebook.bump = ctx.bumps.notebook;
        }

        require_keys_eq!(notebook.owner, owner_key, NotesError::Unauthorized);
        require_eq!(note_id, notebook.next_note_id, NotesError::InvalidNoteId);

        let note = &mut ctx.accounts.note;
        note.owner = owner_key;
        note.id = note_id;
        note.title = title;
        note.content = content;
        note.timestamp = Clock::get()?.unix_timestamp;
        note.bump = ctx.bumps.note;

        notebook.next_note_id = notebook
            .next_note_id
            .checked_add(1)
            .ok_or(NotesError::MathOverflow)?;

        emit!(NoteCreated {
            owner: note.owner,
            note_id: note.id,
            timestamp: note.timestamp,
        });

        Ok(())
    }

    pub fn edit_note(
        ctx: Context<EditNote>,
        note_id: u64,
        title: String,
        content: String,
    ) -> Result<()> {
        validate_note_fields(&title, &content)?;

        let owner_key = ctx.accounts.owner.key();
        let notebook = &ctx.accounts.notebook;
        require_keys_eq!(notebook.owner, owner_key, NotesError::Unauthorized);

        let note = &mut ctx.accounts.note;
        require_keys_eq!(note.owner, owner_key, NotesError::Unauthorized);
        require_eq!(note.id, note_id, NotesError::InvalidNoteId);

        note.title = title;
        note.content = content;
        note.timestamp = Clock::get()?.unix_timestamp;

        emit!(NoteUpdated {
            owner: note.owner,
            note_id: note.id,
            timestamp: note.timestamp,
        });

        Ok(())
    }

    pub fn delete_note(ctx: Context<DeleteNote>, note_id: u64) -> Result<()> {
        let owner_key = ctx.accounts.owner.key();
        let notebook = &ctx.accounts.notebook;
        require_keys_eq!(notebook.owner, owner_key, NotesError::Unauthorized);

        let note = &ctx.accounts.note;
        require_keys_eq!(note.owner, owner_key, NotesError::Unauthorized);
        require_eq!(note.id, note_id, NotesError::InvalidNoteId);

        emit!(NoteDeleted {
            owner: note.owner,
            note_id: note.id,
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }
}

fn validate_note_fields(title: &str, content: &str) -> Result<()> {
    require!(!title.trim().is_empty(), NotesError::TitleRequired);
    require!(!content.trim().is_empty(), NotesError::ContentRequired);
    require!(title.len() <= MAX_TITLE_LEN, NotesError::TitleTooLong);
    require!(content.len() <= MAX_CONTENT_LEN, NotesError::ContentTooLong);
    Ok(())
}

#[derive(Accounts)]
pub struct InitializeNotebook<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(
        init,
        payer = owner,
        space = Notebook::SPACE,
        seeds = [b"notebook", owner.key().as_ref()],
        bump
    )]
    pub notebook: Account<'info, Notebook>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(note_id: u64, title: String, content: String)]
pub struct CreateNote<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(
        init_if_needed,
        payer = owner,
        space = Notebook::SPACE,
        seeds = [b"notebook", owner.key().as_ref()],
        bump
    )]
    pub notebook: Account<'info, Notebook>,
    #[account(
        init,
        payer = owner,
        space = Note::SPACE,
        seeds = [b"note", owner.key().as_ref(), &note_id.to_le_bytes()],
        bump
    )]
    pub note: Account<'info, Note>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(note_id: u64, title: String, content: String)]
pub struct EditNote<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(
        seeds = [b"notebook", owner.key().as_ref()],
        bump = notebook.bump
    )]
    pub notebook: Account<'info, Notebook>,
    #[account(
        mut,
        seeds = [b"note", owner.key().as_ref(), &note_id.to_le_bytes()],
        bump = note.bump
    )]
    pub note: Account<'info, Note>,
}

#[derive(Accounts)]
#[instruction(note_id: u64)]
pub struct DeleteNote<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(
        seeds = [b"notebook", owner.key().as_ref()],
        bump = notebook.bump
    )]
    pub notebook: Account<'info, Notebook>,
    #[account(
        mut,
        close = owner,
        seeds = [b"note", owner.key().as_ref(), &note_id.to_le_bytes()],
        bump = note.bump
    )]
    pub note: Account<'info, Note>,
}

#[account]
pub struct Notebook {
    pub owner: Pubkey,
    pub next_note_id: u64,
    pub bump: u8,
}

impl Notebook {
    pub const SPACE: usize = 8 + 32 + 8 + 1;
}

#[account]
pub struct Note {
    pub owner: Pubkey,
    pub id: u64,
    pub title: String,
    pub content: String,
    pub timestamp: i64,
    pub bump: u8,
}

impl Note {
    pub const SPACE: usize = 8 + 32 + 8 + (4 + MAX_TITLE_LEN) + (4 + MAX_CONTENT_LEN) + 8 + 1;
}

#[event]
pub struct NoteCreated {
    pub owner: Pubkey,
    pub note_id: u64,
    pub timestamp: i64,
}

#[event]
pub struct NoteUpdated {
    pub owner: Pubkey,
    pub note_id: u64,
    pub timestamp: i64,
}

#[event]
pub struct NoteDeleted {
    pub owner: Pubkey,
    pub note_id: u64,
    pub timestamp: i64,
}

#[error_code]
pub enum NotesError {
    #[msg("Only the owner can perform this action.")]
    Unauthorized,
    #[msg("Note title is required.")]
    TitleRequired,
    #[msg("Note content is required.")]
    ContentRequired,
    #[msg("Title exceeds the max allowed length.")]
    TitleTooLong,
    #[msg("Content exceeds the max allowed length.")]
    ContentTooLong,
    #[msg("Invalid note id.")]
    InvalidNoteId,
    #[msg("Arithmetic overflow.")]
    MathOverflow,
}
