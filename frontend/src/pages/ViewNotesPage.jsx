function formatDate(unixTs) {
  if (!unixTs) return '--/--/----'
  const date = new Date(unixTs * 1000)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const year = date.getFullYear()
  return `${month}/${day}/${year}`
}

function ViewNotesPage({
  walletAddress,
  balance,
  shortAddress,
  onDisconnect,
  onNavigate,
  notes,
  selectedNoteId,
  setSelectedNoteId,
  selectedNote,
  isEditing,
  setIsEditing,
  editTitle,
  setEditTitle,
  editContent,
  setEditContent,
  startEdit,
  saveEdit,
  onDelete,
  isSubmitting,
  onRequestAirdrop,
  isAirdropping,
}) {
  return (
    <section className="mx-auto w-full max-w-6xl text-[#4b1d75]">
      <article className="overflow-hidden rounded-3xl border-[8px] border-[#6b2ca3] bg-[#f5f5f6] shadow-[0_20px_46px_rgba(63,25,101,0.2)]">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#d2d2d7] px-5 py-3">
          <h2 className="text-4xl font-extrabold">View Notes</h2>
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#5a397f]">
            <span>{`Wallet: ${shortAddress(walletAddress)}`}</span>
            <span>{`Balance: ${balance} SOL`}</span>
            <button
              type="button"
              onClick={onRequestAirdrop}
              disabled={isAirdropping}
              className="rounded bg-gradient-to-b from-[#8f6ab9] to-[#7a57a2] px-3 py-1 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isAirdropping ? 'Funding...' : 'Free Devnet SOL'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="rounded bg-gradient-to-b from-[#8f6ab9] to-[#7a57a2] px-3 py-1 text-sm font-bold text-white"
            >
              Home
            </button>
            <button
              type="button"
              onClick={onDisconnect}
              className="rounded bg-gradient-to-b from-[#7828c4] to-[#58108e] px-3 py-1 text-sm font-bold text-white"
            >
              Log Out
            </button>
          </div>
        </header>

        <div className="grid gap-5 p-5 lg:grid-cols-2">
          <div>
            <h3 className="text-3xl font-extrabold">My Notes</h3>
            <div className="mt-2 grid gap-3">
              {notes.length === 0 ? (
                <p className="rounded border border-[#c9b4e1] bg-[#ece2f7] p-3 text-lg">
                  No notes found on-chain for this wallet.
                </p>
              ) : (
                notes.map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => {
                      setSelectedNoteId(note.id)
                      setIsEditing(false)
                    }}
                    className={`rounded border-2 p-3 text-left ${
                      selectedNoteId === note.id
                        ? 'border-[#6f2db0] bg-[#dcc9ef]'
                        : 'border-[#8d45c6] bg-[#ede3f8]'
                    }`}
                  >
                    <h4 className="text-2xl font-extrabold">{note.title}</h4>
                    <p className="mt-1 text-lg text-[#563678]">{note.content.slice(0, 120)}</p>
                    <p className="mt-1 text-right text-sm font-semibold text-[#684497]">
                      {formatDate(note.timestamp)}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>

          <div>
            {!selectedNote ? (
              <p className="rounded border border-[#c9b4e1] bg-[#ece2f7] p-3 text-lg">
                Select a note to view details.
              </p>
            ) : (
              <>
                {isEditing ? (
                  <div className="grid gap-2">
                    <label className="text-lg font-bold" htmlFor="edit-title">
                      Title
                    </label>
                    <input
                      id="edit-title"
                      value={editTitle}
                      onChange={(event) => setEditTitle(event.target.value)}
                      className="rounded border-2 border-[#8035bf] bg-[#f8f8f8] px-3 py-2 text-lg outline-none focus:ring-2 focus:ring-[#8035bf]"
                    />
                    <label className="text-lg font-bold" htmlFor="edit-content">
                      Content
                    </label>
                    <textarea
                      id="edit-content"
                      value={editContent}
                      onChange={(event) => setEditContent(event.target.value)}
                      className="min-h-48 rounded border-2 border-[#8035bf] bg-[#f8f8f8] px-3 py-2 text-lg outline-none focus:ring-2 focus:ring-[#8035bf]"
                    />
                  </div>
                ) : (
                  <>
                    <h3 className="text-3xl font-extrabold">{selectedNote.title}</h3>
                    <p className="mt-2 text-sm text-[#6e4b96]">{formatDate(selectedNote.timestamp)}</p>
                    <hr className="my-3 border-t-2 border-[#d0d0d4]" />
                    <p className="whitespace-pre-wrap text-lg leading-relaxed text-[#50316e]">
                      {selectedNote.content}
                    </p>
                  </>
                )}

                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  {isEditing ? (
                    <>
                      <button
                        type="button"
                        onClick={saveEdit}
                        disabled={isSubmitting}
                        className="min-w-32 rounded-md border-[3px] border-[#efe6fb] bg-gradient-to-b from-[#8f6ab9] to-[#7a57a2] px-4 py-2 text-xl font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Save Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="min-w-32 rounded-md border-[3px] border-[#efe6fb] bg-gradient-to-b from-[#8f6ab9] to-[#7a57a2] px-4 py-2 text-xl font-extrabold text-white"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={startEdit}
                        className="min-w-32 rounded-md border-[3px] border-[#efe6fb] bg-gradient-to-b from-[#8f6ab9] to-[#7a57a2] px-4 py-2 text-xl font-extrabold text-white"
                      >
                        Edit Note
                      </button>
                      <button
                        type="button"
                        onClick={onDelete}
                        disabled={isSubmitting}
                        className="min-w-32 rounded-md border-[3px] border-[#efe6fb] bg-gradient-to-b from-[#7828c4] to-[#58108e] px-4 py-2 text-xl font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Delete Note
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </article>
    </section>
  )
}

export default ViewNotesPage
