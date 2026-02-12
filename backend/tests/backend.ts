import * as anchor from "@coral-xyz/anchor";
import { BN } from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Backend } from "../target/types/backend";
import { expect } from "chai";

describe("backend", () => {
  // Configure the client to use the local cluster.
  anchor.setProvider(anchor.AnchorProvider.env());

  const program = anchor.workspace.backend as Program<Backend>;
  const owner = program.provider.publicKey;

  const [notebookPda] = anchor.web3.PublicKey.findProgramAddressSync(
    [Buffer.from("notebook"), owner.toBuffer()],
    program.programId
  );

  const getNotePda = (noteId: BN) =>
    anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("note"), owner.toBuffer(), noteId.toArrayLike(Buffer, "le", 8)],
      program.programId
    )[0];

  it("creates, edits and deletes note accounts", async () => {
    const noteId = new BN(0);
    const notePda = getNotePda(noteId);

    await program.methods
      .createNote(noteId, "My First Note", "Anchor + Solana storage")
      .accountsPartial({
        owner,
        notebook: notebookPda,
        note: notePda,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();

    const createdNote = await program.account.note.fetch(notePda);
    expect(createdNote.id.toString()).eq("0");
    expect(createdNote.title).eq("My First Note");
    expect(createdNote.content).eq("Anchor + Solana storage");

    await program.methods
      .editNote(noteId, "Updated Note", "Updated content")
      .accountsPartial({
        owner,
        notebook: notebookPda,
        note: notePda,
      })
      .rpc();

    const updatedNote = await program.account.note.fetch(notePda);
    expect(updatedNote.title).eq("Updated Note");
    expect(updatedNote.content).eq("Updated content");

    await program.methods
      .deleteNote(noteId)
      .accountsPartial({
        owner,
        notebook: notebookPda,
        note: notePda,
      })
      .rpc();

    try {
      await program.account.note.fetch(notePda);
      expect.fail("note account should be deleted");
    } catch (err: unknown) {
      const message = String(err);
      expect(message).to.include("Account does not exist");
    }
  });
});
