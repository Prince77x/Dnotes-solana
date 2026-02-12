# ✅ DNotes Mini Project — Development Guide

Use this as your step-by-step roadmap to build a complete Solana dApp.

---

## 🟣 PHASE 1 — Project Setup

### Backend (Anchor)

```bash
anchor init dnotes
cd dnotes
```

This creates:

```
programs/dnotes/src/lib.rs   ← smart contract
Anchor.toml                 ← config
```

---

### Frontend

Inside `dnotes/`:

```bash
npx create-react-app app
cd app
npm install
```

Install Solana libraries:

```bash
npm install @solana/web3.js @project-serum/anchor
npm install @solana/wallet-adapter-react
npm install @solana/wallet-adapter-phantom
```

---

### ✅ Phase 1 Goal

- ✔ Anchor project runs  
- ✔ React app shows on localhost  

---

## 🟣 PHASE 2 — Wallet Login (VERY IMPORTANT)

Create:

```
app/src/ConnectWallet.jsx
```

### Simple Phantom Connect

```js
const connectWallet = async () => {
  const resp = await window.solana.connect();
  console.log(resp.publicKey.toString());
};
```

Show in UI:

- Connect Wallet button  
- Wallet Address  

---

### ✅ Phase 2 Goal

- ✔ Phantom popup opens  
- ✔ Public key visible on screen  

---

## 🟣 PHASE 3 — Anchor Smart Contract

File:

```
programs/dnotes/src/lib.rs
```

### Note Account

```rust
#[account]
pub struct Note {
    pub owner: Pubkey,
    pub title: String,
    pub content: String,
    pub timestamp: i64,
}
```

---

### Instructions

1. create_note  
2. update_note  
3. delete_note  

Example:

```rust
pub fn create_note(...) -> Result<()> {
   // store data
}
```

---

### ✅ Phase 3 Goal

- ✔ anchor build  
- ✔ Test create note  

---

## 🟣 PHASE 4 — PDA Design

PDA seed:

```rust
["note", user.key().as_ref(), title.as_bytes()]
```

### Why

- Each note unique  
- User owns notes  
- No overwrite  

---

### ✅ Phase 4 Goal

- ✔ PDA derived correctly  

---

## 🟣 PHASE 5 — React → Anchor Integration

This is where frontend talks to blockchain.

### Create Note UI

- title  
- content  
- submit button  

Call:

```js
program.methods.createNote(...)
```

---

### Fetch Notes

```js
program.account.note.all()
```

Display:

- My Notes  

---

### ✅ Phase 5 Goal

- ✔ Notes stored on Solana  
- ✔ Notes visible in UI  

---

## 🟣 PHASE 6 — Update / Delete

Add buttons:

- ✏ Edit  
- 🗑 Delete  

Call:

```js
updateNote()
deleteNote()
```

---

### ✅ Phase 6 Goal

- ✔ Full CRUD  

---

## 🟣 PHASE 7 — UI Styling

Use Tailwind or CSS:

- Cards  
- Buttons  
- Forms  

Make it clean.

---

## 🟣 PHASE 8 — Testing

Terminal:

```bash
solana-test-validator
anchor test
```

---

## 🟣 PHASE 9 — Deployment

### Backend

```bash
anchor deploy
```

### Frontend

```bash
npm run build
```

Upload build folder to:

- Vercel  
- Netlify  

---

## 🟢 FINAL OUTPUT

You will have:

- ✅ Smart Contract  
- ✅ Phantom Login  
- ✅ React UI  
- ✅ On-chain Notes  
- ✅ Full CRUD  

This is a REAL Web3 project.

---

## ⭐ Important

Since you’re already learning:

- React  
- JavaScript  
- Rust  
- Anchor  
- Solana  

This project will:

🔥 Teach fullstack blockchain  
🔥 Look great on your resume  
🔥 Help in hackathons  
🔥 Prepare you for MERN + Web3  

---

Happy building 🚀
