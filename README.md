<<<<<<< HEAD
# POT_Copilot
=======
# POT Copilot 🤖

POT Copilot is an AI-powered, natural language transaction assistant for the Portaldot blockchain. It parses user prompts into secure, typed transaction blueprints and provides a rich interactive signing lifecycle.

🏆 **Hackathon Track**: AI-Powered Onchain Workflows

---

## Key Features

1. **Groq AI Intent Parsing**: Powered by Groq's high-speed LLM inference (using `llama-3.3-70b-versatile` with automatic fallback to `llama3-8b-8192`) to resolve natural language prompts like `"send 15 POT to Alice every Friday"` into structured transactions.
2. **Dual-Layer Fallback Parser**: Seamlessly falls back to a local regex/keyword-matching engine if Groq's API is rate-limited or offline, ensuring uninterrupted uptime.
3. **Interactive Parameter Tweak Form**: Users can modify parsed intents directly inline in the chat bubble before extrinsic payload compilation.
4. **Structured Extrinsic Tickets**: Inline receipts with collapsible hex-payload explorers and step-by-step transaction state tracking.
5. **Active Schedules Panel**: Pause, resume, and cancel automated recurring transactions from a dedicated dashboard.
6. **Address Book (localStorage)**: Map names to SS58 addresses for immediate alias resolution before prompt evaluation.
7. **Command Palette (Ctrl+K)**: Quick access to prefilled prompt templates to speed up interaction.
8. **Mock Balance & Faucet**: Dynamic count-up balance widget, USD converter, and SVG sparkline chart.
9. **Demo Mode Tour**: Interactive tour auto-types and runs an automated sequence demonstrating full capabilities.

---

## Cognitive Workflow Architecture

```mermaid
graph TD
    A[Natural Language Prompt] --> B[SS58 Address Book Resolver]
    B --> C[Groq LLM Intent Parser]
    C -- Success --> D[Vite Client Visual Parameter Editor]
    C -- API Error / Offline --> C2[Local Regex Fallback Parser]
    C2 --> D
    D --> E[Vite Client Extrinsic Ticket Preview]
    E --> F[Polkadot.js Local Signing Interface]
    F --> G[Portaldot Node RPC Broadcast]
    G --> H[Submission History Feed]
```

---

## Local Development

### 1. Configure Environment Variables
Copy the template configuration file and fill in your variables:
```bash
cd frontend
cp .env.example .env
```
Ensure you have your **Groq API Key** defined in `frontend/.env`:
```env
GROQ_API_KEY=your_groq_api_key_here
```

### 2. Start Backend Orchestrator
We provide two backend orchestrators for compatibility:

#### Option A: Lightweight Node Server (Recommended/No compilation needed)
```bash
cd backend
node mock-server.js
```
The Node mock backend is fully integrated with Groq API parsing, loading your API key automatically from `frontend/.env`.

#### Option B: Rust Server (Requires Rust installation)
```bash
cd backend
cargo run
```

### 3. Start Frontend Dashboard
Install Node dependencies and start the Vite development server:
```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173/`** to interact with the application.

---

## Environment Configuration

The backend and frontend load settings from `.env` files. The following parameters are supported:

| Variable | Description | Default |
|----------|-------------|---------|
| `GROQ_API_KEY` | Groq API Key for high-speed LLM intent parsing | `gsk_tiaXw4Ed6...` |
| `PORTALDOT_RPC_URL` | WebSocket RPC target node | `ws://localhost:9944` |
| `OLLAMA_URL` | Ollama model endpoint (Legacy fallback) | `http://localhost:11434` |
| `ANTHROPIC_API_KEY` | Optional Anthropic API key | `optional_fallback` |
| `PORT` | Frontend dev server port | `3001` |

---

## License

This project is licensed under the MIT License - see the LICENSE file for details.
>>>>>>> 5723a3f (Initial Commit)
