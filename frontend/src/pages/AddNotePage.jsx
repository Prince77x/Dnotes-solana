function AddNotePage({
  walletAddress,
  balance,
  shortAddress,
  onDisconnect,
  onNavigate,
  onCreate,
  createTitle,
  setCreateTitle,
  createContent,
  setCreateContent,
  isSubmitting,
  onRequestAirdrop,
  isAirdropping,
}) {
  return (
    <section className="mx-auto w-full max-w-6xl text-[#4b1d75]">
      <article className="overflow-hidden rounded-3xl border-[8px] border-[#6b2ca3] bg-[#f5f5f6] shadow-[0_20px_46px_rgba(63,25,101,0.2)]">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#d2d2d7] px-5 py-3">
          <h2 className="text-4xl font-extrabold">Create Note</h2>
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

        <form onSubmit={onCreate} className="grid gap-2 px-5 py-4">
          <label className="text-xl font-bold" htmlFor="create-title">
            Title
          </label>
          <input
            id="create-title"
            value={createTitle}
            onChange={(event) => setCreateTitle(event.target.value)}
            className="rounded border-2 border-[#8035bf] bg-[#f8f8f8] px-3 py-2 text-lg outline-none focus:ring-2 focus:ring-[#8035bf]"
            placeholder="Enter title"
          />
          <label className="mt-1 text-xl font-bold" htmlFor="create-content">
            Content
          </label>
          <textarea
            id="create-content"
            value={createContent}
            onChange={(event) => setCreateContent(event.target.value)}
            className="min-h-48 rounded border-2 border-[#8035bf] bg-[#f8f8f8] px-3 py-2 text-lg outline-none focus:ring-2 focus:ring-[#8035bf]"
            placeholder="Enter your note..."
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="mx-auto mt-3 w-full max-w-56 rounded-md border-[3px] border-[#efe6fb] bg-gradient-to-b from-[#7828c4] to-[#58108e] px-4 py-2 text-3xl font-extrabold text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Save Note
          </button>
        </form>
      </article>
    </section>
  )
}

export default AddNotePage
