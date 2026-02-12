function HomePage({
  walletAddress,
  balance,
  onNavigate,
  onDisconnect,
  shortAddress,
  onRequestAirdrop,
  isAirdropping,
}) {
  return (
    <section className="mx-auto w-full max-w-6xl text-[#4b1d75]">
      <article className="overflow-hidden rounded-3xl border-[8px] border-[#6b2ca3] bg-[#f5f5f6] shadow-[0_20px_46px_rgba(63,25,101,0.2)]">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#d2d2d7] px-5 py-3">
          <h2 className="text-4xl font-extrabold">DNotes</h2>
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
              onClick={onDisconnect}
              className="rounded bg-gradient-to-b from-[#7828c4] to-[#58108e] px-3 py-1 text-sm font-bold text-white"
            >
              Log Out
            </button>
          </div>
        </header>

        <div className="grid gap-5 p-6 md:grid-cols-2">
          <button
            type="button"
            onClick={() => onNavigate('/add-note')}
            className="rounded-2xl border-2 border-[#8d45c6] bg-[#ede3f8] p-8 text-left transition hover:bg-[#dcc9ef]"
          >
            <h3 className="text-3xl font-extrabold">Add Notes</h3>
            <p className="mt-2 text-lg text-[#563678]">Open note creation form.</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/view-notes')}
            className="rounded-2xl border-2 border-[#8d45c6] bg-[#ede3f8] p-8 text-left transition hover:bg-[#dcc9ef]"
          >
            <h3 className="text-3xl font-extrabold">View Notes</h3>
            <p className="mt-2 text-lg text-[#563678]">See, edit, and delete your notes.</p>
          </button>
        </div>
      </article>
    </section>
  )
}

export default HomePage
