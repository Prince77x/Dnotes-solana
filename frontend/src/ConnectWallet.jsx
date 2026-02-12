import { useEffect, useMemo, useState } from 'react'
import AddNotePage from './pages/AddNotePage'
import HomePage from './pages/HomePage'
import ViewNotesPage from './pages/ViewNotesPage'

const PROGRAM_ID = '3WDXPeveJyaeKZq5Gu2wmKyJPKHuiTz1HDXKrHjyonNb'
const RPC_ENDPOINT = 'https://api.devnet.solana.com'
const ROUTES = new Set(['/', '/add-note', '/view-notes'])

const encoder = new TextEncoder()
const decoder = new TextDecoder()

const toBytesU32 = (value) => {
  const arr = new Uint8Array(4)
  new DataView(arr.buffer).setUint32(0, value, true)
  return arr
}

const toBytesU64 = (value) => {
  const arr = new Uint8Array(8)
  new DataView(arr.buffer).setBigUint64(0, BigInt(value), true)
  return arr
}

const readU32 = (arr, offset) =>
  new DataView(arr.buffer, arr.byteOffset + offset, 4).getUint32(0, true)

const readU64 = (arr, offset) =>
  new DataView(arr.buffer, arr.byteOffset + offset, 8).getBigUint64(0, true)

const readI64 = (arr, offset) =>
  new DataView(arr.buffer, arr.byteOffset + offset, 8).getBigInt64(0, true)

const concatBytes = (...chunks) => {
  const size = chunks.reduce((sum, part) => sum + part.length, 0)
  const out = new Uint8Array(size)
  let cursor = 0
  for (const chunk of chunks) {
    out.set(chunk, cursor)
    cursor += chunk.length
  }
  return out
}

const same8 = (left, right) => {
  if (!left || !right || left.length < 8 || right.length < 8) return false
  for (let i = 0; i < 8; i += 1) {
    if (left[i] !== right[i]) return false
  }
  return true
}

const shortAddress = (address) =>
  address ? `${address.slice(0, 4)}...${address.slice(-4)}` : 'Not connected'

const getCurrentRoute = () => {
  const raw = window.location.hash.replace(/^#/, '') || '/'
  return ROUTES.has(raw) ? raw : '/'
}

const getWeb3 = () => {
  const web3 = window?.solanaWeb3
  if (!web3) {
    throw new Error('Solana Web3 script is not loaded.')
  }
  return web3
}

const buildDiscriminator = async (scope, name) => {
  const input = encoder.encode(`${scope}:${name}`)
  const hash = await crypto.subtle.digest('SHA-256', input)
  return new Uint8Array(hash).slice(0, 8)
}

async function makeClient(walletAddress) {
  const web3 = getWeb3()
  const {
    Connection,
    PublicKey,
    Transaction,
    TransactionInstruction,
    SystemProgram,
  } = web3
  const connection = new Connection(RPC_ENDPOINT, 'confirmed')
  const ownerPk = new PublicKey(walletAddress)
  const programId = new PublicKey(PROGRAM_ID)

  const [notebookPda] = PublicKey.findProgramAddressSync(
    [encoder.encode('notebook'), ownerPk.toBytes()],
    programId,
  )

  const toNotePda = (noteId) =>
    PublicKey.findProgramAddressSync(
      [encoder.encode('note'), ownerPk.toBytes(), toBytesU64(noteId)],
      programId,
    )[0]

  const makeIxData = async (ixName, argsPayload = new Uint8Array()) => {
    const discriminator = await buildDiscriminator('global', ixName)
    return concatBytes(discriminator, argsPayload)
  }

  const sendInstruction = async (ixName, keys, argsPayload) => {
    const data = await makeIxData(ixName, argsPayload)
    const ix = new TransactionInstruction({ keys, programId, data })
    const tx = new Transaction().add(ix)
    tx.feePayer = ownerPk
    const latest = await connection.getLatestBlockhash('confirmed')
    tx.recentBlockhash = latest.blockhash

    const result = await window.solana.signAndSendTransaction(tx)
    await connection.confirmTransaction(
      {
        signature: result.signature,
        blockhash: latest.blockhash,
        lastValidBlockHeight: latest.lastValidBlockHeight,
      },
      'confirmed',
    )
  }

  const loadNotebook = async () => {
    const info = await connection.getAccountInfo(notebookPda)
    if (!info) return { nextNoteId: 0 }
    const bytes = new Uint8Array(info.data)
    return { nextNoteId: Number(readU64(bytes, 40)) }
  }

  const loadBalance = async () => {
    const lamports = await connection.getBalance(ownerPk, 'confirmed')
    return (lamports / 1_000_000_000).toFixed(4)
  }

  const loadNotes = async () => {
    const noteDisc = await buildDiscriminator('account', 'Note')
    const accounts = await connection.getProgramAccounts(programId, {
      filters: [{ memcmp: { offset: 8, bytes: walletAddress } }],
    })

    const notes = []
    for (const item of accounts) {
      const bytes = new Uint8Array(item.account.data)
      if (!same8(bytes.subarray(0, 8), noteDisc)) continue

      let offset = 8 + 32
      const id = Number(readU64(bytes, offset))
      offset += 8

      const titleLen = readU32(bytes, offset)
      offset += 4
      const title = decoder.decode(bytes.slice(offset, offset + titleLen))
      offset += titleLen

      const contentLen = readU32(bytes, offset)
      offset += 4
      const content = decoder.decode(bytes.slice(offset, offset + contentLen))
      offset += contentLen

      const timestamp = Number(readI64(bytes, offset))
      notes.push({ id, title, content, timestamp })
    }

    notes.sort((a, b) => b.timestamp - a.timestamp)
    return notes
  }

  const createNote = async (title, content) => {
    const notebook = await loadNotebook()
    const nextId = notebook.nextNoteId
    const notePda = toNotePda(nextId)
    const payload = concatBytes(
      toBytesU64(nextId),
      toBytesU32(encoder.encode(title).length),
      encoder.encode(title),
      toBytesU32(encoder.encode(content).length),
      encoder.encode(content),
    )

    await sendInstruction(
      'create_note',
      [
        { pubkey: ownerPk, isSigner: true, isWritable: true },
        { pubkey: notebookPda, isSigner: false, isWritable: true },
        { pubkey: notePda, isSigner: false, isWritable: true },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      ],
      payload,
    )
  }

  const editNote = async (noteId, title, content) => {
    const notePda = toNotePda(noteId)
    const payload = concatBytes(
      toBytesU64(noteId),
      toBytesU32(encoder.encode(title).length),
      encoder.encode(title),
      toBytesU32(encoder.encode(content).length),
      encoder.encode(content),
    )

    await sendInstruction(
      'edit_note',
      [
        { pubkey: ownerPk, isSigner: true, isWritable: true },
        { pubkey: notebookPda, isSigner: false, isWritable: false },
        { pubkey: notePda, isSigner: false, isWritable: true },
      ],
      payload,
    )
  }

  const deleteNote = async (noteId) => {
    const notePda = toNotePda(noteId)
    await sendInstruction(
      'delete_note',
      [
        { pubkey: ownerPk, isSigner: true, isWritable: true },
        { pubkey: notebookPda, isSigner: false, isWritable: false },
        { pubkey: notePda, isSigner: false, isWritable: true },
      ],
      toBytesU64(noteId),
    )
  }

  const requestAirdrop = async (solAmount = 1) => {
    const lamports = Math.floor(solAmount * 1_000_000_000)
    const signature = await connection.requestAirdrop(ownerPk, lamports)
    await connection.confirmTransaction(signature, 'confirmed')
  }

  return {
    loadBalance,
    loadNotes,
    createNote,
    editNote,
    deleteNote,
    requestAirdrop,
  }
}

function ConnectWallet() {
  const [route, setRoute] = useState(getCurrentRoute)
  const [walletAddress, setWalletAddress] = useState('')
  const [balance, setBalance] = useState('--')
  const [notes, setNotes] = useState([])
  const [selectedNoteId, setSelectedNoteId] = useState(null)
  const [createTitle, setCreateTitle] = useState('')
  const [createContent, setCreateContent] = useState('')
  const [editTitle, setEditTitle] = useState('')
  const [editContent, setEditContent] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [isConnecting, setIsConnecting] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isAirdropping, setIsAirdropping] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  const isPhantomInstalled = useMemo(
    () => Boolean(window?.solana?.isPhantom),
    [],
  )
  const selectedNote = notes.find((item) => item.id === selectedNoteId) || null

  useEffect(() => {
    const onHashChange = () => setRoute(getCurrentRoute())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const navigate = (path) => {
    const next = ROUTES.has(path) ? path : '/'
    window.location.hash = next
    setRoute(next)
  }

  const refreshDashboard = async (address) => {
    const client = await makeClient(address)
    const [nextBalance, nextNotes] = await Promise.all([
      client.loadBalance(),
      client.loadNotes(),
    ])
    setBalance(nextBalance)
    setNotes(nextNotes)
    setSelectedNoteId(nextNotes[0]?.id ?? null)
  }

  const connectWallet = async () => {
    if (!window?.solana) {
      setError('Phantom wallet not found. Install Phantom to continue.')
      return
    }

    try {
      setError('')
      setStatus('')
      setIsConnecting(true)
      const resp = await window.solana.connect()
      const address = resp.publicKey.toString()
      console.log(address)
      setWalletAddress(address)
      setStatus('Loading on-chain notes...')
      await refreshDashboard(address)
      setStatus(`Connected: ${shortAddress(address)}`)
      navigate('/')
    } catch (connectErr) {
      setError(connectErr?.message ?? 'Wallet connection failed.')
    } finally {
      setIsConnecting(false)
    }
  }

  const disconnectWallet = async () => {
    try {
      if (window?.solana?.disconnect) {
        await window.solana.disconnect()
      }
    } finally {
      setWalletAddress('')
      setBalance('--')
      setNotes([])
      setSelectedNoteId(null)
      setCreateTitle('')
      setCreateContent('')
      setEditTitle('')
      setEditContent('')
      setIsEditing(false)
      setStatus('Disconnected.')
      setError('')
      navigate('/')
    }
  }

  const onCreate = async (event) => {
    event.preventDefault()
    const title = createTitle.trim()
    const content = createContent.trim()
    if (!title || !content) {
      setError('Title and content are required.')
      return
    }
    try {
      setError('')
      setIsSubmitting(true)
      setStatus('Transaction pending: create note...')
      const client = await makeClient(walletAddress)
      await client.createNote(title, content)
      await refreshDashboard(walletAddress)
      setCreateTitle('')
      setCreateContent('')
      setStatus('Transaction success: note created.')
      navigate('/view-notes')
    } catch (submitErr) {
      setStatus('Transaction failed.')
      setError(submitErr?.message ?? 'Unable to create note.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const startEdit = () => {
    if (!selectedNote) return
    setEditTitle(selectedNote.title)
    setEditContent(selectedNote.content)
    setIsEditing(true)
  }

  const saveEdit = async () => {
    if (!selectedNote) return
    const title = editTitle.trim()
    const content = editContent.trim()
    if (!title || !content) {
      setError('Title and content are required.')
      return
    }
    try {
      setError('')
      setIsSubmitting(true)
      setStatus('Transaction pending: edit note...')
      const client = await makeClient(walletAddress)
      await client.editNote(selectedNote.id, title, content)
      await refreshDashboard(walletAddress)
      setIsEditing(false)
      setStatus('Transaction success: note updated.')
    } catch (submitErr) {
      setStatus('Transaction failed.')
      setError(submitErr?.message ?? 'Unable to update note.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const onDelete = async () => {
    if (!selectedNote) return
    const confirmed = window.confirm('Delete this note?')
    if (!confirmed) return
    try {
      setError('')
      setIsSubmitting(true)
      setStatus('Transaction pending: delete note...')
      const client = await makeClient(walletAddress)
      await client.deleteNote(selectedNote.id)
      await refreshDashboard(walletAddress)
      setIsEditing(false)
      setStatus('Transaction success: note deleted.')
    } catch (submitErr) {
      setStatus('Transaction failed.')
      setError(submitErr?.message ?? 'Unable to delete note.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const onRequestAirdrop = async () => {
    if (!walletAddress) return
    try {
      setError('')
      setIsAirdropping(true)
      setStatus('Requesting free devnet SOL...')
      const client = await makeClient(walletAddress)
      const amounts = [1, 0.5, 0.25, 0.1]
      let fundedAmount = null

      for (const amount of amounts) {
        try {
          await client.requestAirdrop(amount)
          fundedAmount = amount
          break
        } catch (attemptErr) {
          const msg = String(attemptErr?.message ?? attemptErr)
          if (!msg.includes('429')) {
            throw attemptErr
          }
        }
      }

      if (fundedAmount === null) {
        throw new Error(
          '429 faucet limited. Open https://faucet.solana.com and request devnet SOL manually.',
        )
      }

      await refreshDashboard(walletAddress)
      setStatus(`Airdrop success: +${fundedAmount} SOL on devnet.`)
    } catch (airdropErr) {
      setStatus('Airdrop failed.')
      setError(
        airdropErr?.message ??
          'Faucet limit reached. Use https://faucet.solana.com or try again later.',
      )
    } finally {
      setIsAirdropping(false)
    }
  }

  if (!walletAddress) {
    return (
      <section className="mx-auto w-full max-w-6xl">
        <article className="min-h-[70vh] overflow-hidden rounded-[32px] border-[9px] border-[#6b2ca3] bg-[#f5f5f6] text-[#4b1d75] shadow-[0_24px_60px_rgba(63,25,101,0.24)]">
          <header className="border-b-2 border-[#d2d2d7] px-5 py-4 text-3xl font-extrabold">
            Connect Wallet
          </header>
          <div className="grid min-h-[58vh] place-items-center px-4 text-center">
            <div className="w-full max-w-3xl">
              <h1 className="text-5xl font-extrabold md:text-6xl">Welcome to DNotes</h1>
              <p className="mt-4 text-2xl text-[#5f4084]">
                Your decentralized notes on Solana
              </p>
              <button
                className="mt-10 w-full max-w-xl rounded-md border-[3px] border-[#efe6fb] bg-gradient-to-b from-[#7828c4] to-[#58108e] px-5 py-3 text-3xl font-extrabold text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
                type="button"
                onClick={connectWallet}
                disabled={isConnecting || !isPhantomInstalled}
              >
                {isConnecting ? 'Connecting...' : 'Connect Wallet'}
              </button>
              {error ? (
                <p className="mx-auto mt-4 max-w-xl rounded-md border border-red-200 bg-red-50 px-3 py-2 text-left text-sm text-red-700">
                  {error}
                </p>
              ) : null}
            </div>
          </div>
        </article>
      </section>
    )
  }

  return (
    <>
      {route === '/add-note' ? (
        <AddNotePage
          walletAddress={walletAddress}
          balance={balance}
          shortAddress={shortAddress}
          onDisconnect={disconnectWallet}
          onNavigate={navigate}
          onCreate={onCreate}
          createTitle={createTitle}
          setCreateTitle={setCreateTitle}
          createContent={createContent}
          setCreateContent={setCreateContent}
          isSubmitting={isSubmitting}
          onRequestAirdrop={onRequestAirdrop}
          isAirdropping={isAirdropping}
        />
      ) : null}

      {route === '/view-notes' ? (
        <ViewNotesPage
          walletAddress={walletAddress}
          balance={balance}
          shortAddress={shortAddress}
          onDisconnect={disconnectWallet}
          onNavigate={navigate}
          notes={notes}
          selectedNoteId={selectedNoteId}
          setSelectedNoteId={setSelectedNoteId}
          selectedNote={selectedNote}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          editTitle={editTitle}
          setEditTitle={setEditTitle}
          editContent={editContent}
          setEditContent={setEditContent}
          startEdit={startEdit}
          saveEdit={saveEdit}
          onDelete={onDelete}
          isSubmitting={isSubmitting}
          onRequestAirdrop={onRequestAirdrop}
          isAirdropping={isAirdropping}
        />
      ) : null}

      {route === '/' ? (
        <HomePage
          walletAddress={walletAddress}
          balance={balance}
          onNavigate={navigate}
          onDisconnect={disconnectWallet}
          shortAddress={shortAddress}
          onRequestAirdrop={onRequestAirdrop}
          isAirdropping={isAirdropping}
        />
      ) : null}

      {status ? (
        <p className="mx-auto mt-3 w-full max-w-6xl rounded border border-[#bca2dc] bg-white/70 px-3 py-2 text-sm text-[#4b1d75]">
          {status}
        </p>
      ) : null}
      {error ? (
        <p className="mx-auto mt-2 w-full max-w-6xl rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </>
  )
}

export default ConnectWallet
