const http = require('http');
const fs = require('fs');
const path = require('path');
const https = require('https');
const { crypto } = require('crypto');

const PORT = 8080;

// In-memory databases
let history = [];
let scheduled = [];

// Load environment variables manually
let groqApiKey = process.env.GROQ_API_KEY || '';

try {
  const pathsToCheck = [
    path.join(__dirname, '.env'),
    path.join(__dirname, '..', '.env'),
    path.join(__dirname, '../frontend', '.env')
  ];
  for (const p of pathsToCheck) {
    if (fs.existsSync(p)) {
      const envContent = fs.readFileSync(p, 'utf8');
      const lines = envContent.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
          const parts = trimmed.split('=');
          const key = parts[0].trim();
          const val = parts.slice(1).join('=').trim().replace(/['"]/g, '');
          if (key === 'GROQ_API_KEY') {
            groqApiKey = val;
          }
        }
      }
    }
  }
} catch (e) {
  console.log("Error reading env files:", e.message);
}

// Load AI Prompts
let systemInstruction = `You are POT Copilot, a blockchain transaction intent parser for the Portaldot network.

Convert natural language into a strict JSON object. Do not include markdown, prose, or comments.

Supported actions:
- transfer
- stake
- contract_call
- balance_query
- cancel_schedule

Security rules:
- Never ask for private keys, seed phrases, or raw wallet secrets.
- Preserve ambiguity as null instead of inventing recipients or amounts.
- Include scheduling phrases exactly when the user requests delayed or recurring execution.`;

let fewShots = [];

try {
  const sysPromptPath = path.join(__dirname, '../ai/system_prompt.txt');
  if (fs.existsSync(sysPromptPath)) {
    systemInstruction = fs.readFileSync(sysPromptPath, 'utf8').trim();
  }
  const fewShotsPath = path.join(__dirname, '../ai/fewshot_examples.json');
  if (fs.existsSync(fewShotsPath)) {
    fewShots = JSON.parse(fs.readFileSync(fewShotsPath, 'utf8'));
  }
} catch (e) {
  console.log("Could not load AI definitions, using hardcoded fallbacks:", e.message);
}

// Helper to extract amount from prompt (Fallback Parser)
function extractAmount(prompt) {
  const match = prompt.match(/\b\d+(\.\d+)?\b/);
  return match ? parseFloat(match[0]) : null;
}

// Helper to extract recipient (Fallback Parser)
function extractRecipient(prompt) {
  const words = prompt.split(/\s+/);
  for (let i = 0; i < words.length - 1; i++) {
    if (words[i].toLowerCase() === 'to') {
      return words[i + 1].replace(/[^a-zA-Z0-9]/g, '');
    }
  }
  return null;
}

// Helper to extract schedule (Fallback Parser)
function extractSchedule(prompt) {
  const lower = prompt.toLowerCase();
  const markers = [' every ', ' after ', ' at ', ' tomorrow', ' friday'];
  for (const marker of markers) {
    const index = lower.indexOf(marker);
    if (index !== -1) {
      return prompt.substring(index).trim();
    }
  }
  return null;
}

// Fallback Intent Parser Logic (Regex/Keyword based)
function fallbackParseIntent(prompt) {
  const normalized = prompt.trim().toLowerCase();

  if (normalized.includes('balance')) {
    return {
      action: 'balance_query',
      token: 'POT',
      amount: null,
      recipient: null,
      schedule: null,
      memo: prompt
    };
  }

  if (normalized.includes('cancel')) {
    return {
      action: 'cancel_schedule',
      token: 'POT',
      amount: null,
      recipient: null,
      schedule: extractSchedule(prompt),
      memo: prompt
    };
  }

  if (normalized.includes('stake')) {
    return {
      action: 'stake',
      token: 'POT',
      amount: extractAmount(prompt),
      recipient: null,
      schedule: extractSchedule(prompt),
      memo: prompt
    };
  }

  return {
    action: 'transfer',
    token: 'POT',
    amount: extractAmount(prompt),
    recipient: extractRecipient(prompt),
    schedule: extractSchedule(prompt),
    memo: prompt
  };
}

// Core Groq Client
function queryGroq(prompt, modelName = 'llama-3.3-70b-versatile') {
  return new Promise((resolve, reject) => {
    if (!groqApiKey) {
      return reject(new Error("GROQ_API_KEY is not defined"));
    }

    const messages = [
      { role: 'system', content: systemInstruction }
    ];

    if (fewShots && fewShots.length > 0) {
      fewShots.forEach(example => {
        messages.push({ role: 'user', content: example.input });
        messages.push({ role: 'assistant', content: JSON.stringify(example.output) });
      });
    }

    messages.push({ role: 'user', content: prompt });

    const payload = JSON.stringify({
      model: modelName,
      messages: messages,
      response_format: { type: "json_object" },
      temperature: 0.1
    });

    const options = {
      hostname: 'api.groq.com',
      port: 443,
      path: '/openai/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${groqApiKey}`,
        'Content-Length': Buffer.byteLength(payload)
      },
      timeout: 8000
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            const responseParsed = JSON.parse(data);
            const content = responseParsed.choices[0].message.content;
            const intent = JSON.parse(content);
            resolve(intent);
          } catch (e) {
            reject(new Error("Failed to parse JSON response: " + e.message));
          }
        } else {
          reject(new Error(`API responded with status ${res.statusCode}: ${data}`));
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error("Request timed out"));
    });

    req.write(payload);
    req.end();
  });
}

// Async Intent Parser with Fallback
async function parseIntent(prompt) {
  if (!groqApiKey || groqApiKey === 'optional_fallback') {
    console.log("No valid Groq API key configured. Falling back to local regex parser.");
    return fallbackParseIntent(prompt);
  }

  try {
    const result = await queryGroq(prompt, 'llama-3.3-70b-versatile');
    console.log("Parsed successfully with Groq (llama-3.3-70b-versatile):", JSON.stringify(result));
    return sanitizeIntent(result, prompt);
  } catch (err) {
    console.warn(`Groq primary model failed (${err.message}). Trying fallback model llama3-8b-8192...`);
    try {
      const result = await queryGroq(prompt, 'llama3-8b-8192');
      console.log("Parsed successfully with Groq (llama3-8b-8192):", JSON.stringify(result));
      return sanitizeIntent(result, prompt);
    } catch (err2) {
      console.error("Groq fallback model also failed. Using local regex/keyword parser.", err2.message);
      return fallbackParseIntent(prompt);
    }
  }
}

function sanitizeIntent(result, prompt) {
  return {
    action: result.action || 'transfer',
    token: result.token || 'POT',
    amount: (result.amount !== undefined && result.amount !== null) ? parseFloat(result.amount) : null,
    recipient: result.recipient || null,
    schedule: result.schedule || null,
    memo: result.memo || prompt
  };
}

// Transaction Preview Builder Logic
function buildTxPreview(intent, account) {
  let summary = '';
  const action = intent.action;

  if (action === 'transfer') {
    summary = `Transfer ${intent.amount || 0} ${intent.token} to ${intent.recipient || 'unknown'}`;
  } else if (action === 'stake') {
    summary = `Stake ${intent.amount || 0} ${intent.token}`;
  } else if (action === 'contract_call') {
    summary = 'Prepare smart contract call';
  } else if (action === 'balance_query') {
    summary = 'Query POT account balance';
  } else if (action === 'cancel_schedule') {
    summary = 'Cancel scheduled transaction';
  }

  if (intent.schedule) {
    summary += ` scheduled ${intent.schedule}`;
  }

  const id = require('crypto').randomUUID();

  const unsignedPayload = JSON.stringify({
    chain: 'portaldot',
    pallet: 'balances',
    call: action === 'stake' ? 'bond' : 'transfer_allow_death',
    account: account || '5DevelopmentPortaldotAccount111111111111111111',
    intent: intent,
    nonce_strategy: 'backend_preview_only_wallet_signs'
  });

  return {
    id: id,
    summary: summary,
    estimated_fee: '0.015 POT',
    unsigned_payload: unsignedPayload,
    requires_signature: true,
    created_at: new Date().toISOString()
  };
}

const server = http.createServer((req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  let body = '';
  req.on('data', chunk => {
    body += chunk.toString();
  });

  req.on('end', () => {
    let parsedBody = {};
    if (body) {
      try {
        parsedBody = JSON.parse(body);
      } catch (e) {}
    }

    const url = new URL(req.url, `http://${req.headers.host}`);

    // Route: GET /health
    if (url.pathname === '/health' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', service: 'pot-copilot-mock-backend' }));
      return;
    }

    // Route: POST /parse
    if (url.pathname === '/parse' && req.method === 'POST') {
      parseIntent(parsedBody.prompt || '')
        .then((intent) => {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(intent));
        })
        .catch((err) => {
          console.error("Critical parsing error, using direct fallback:", err);
          const fallback = fallbackParseIntent(parsedBody.prompt || '');
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(fallback));
        });
      return;
    }

    // Route: POST /build-tx
    if (url.pathname === '/build-tx' && req.method === 'POST') {
      const preview = buildTxPreview(parsedBody.intent || {}, parsedBody.account);
      if (parsedBody.intent && parsedBody.intent.schedule) {
        scheduled.push(preview);
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(preview));
      return;
    }

    // Route: POST /submit
    if (url.pathname === '/submit' && req.method === 'POST') {
      const txHash = '0x' + Array.from({length: 32}, () => Math.floor(Math.random()*16).toString(16)).join('');
      const response = {
        status: 'submitted',
        tx_hash: txHash,
        block_hash: null,
        explorer_url: `https://explorer.portaldot.example/tx/${txHash}`
      };

      history.push({
        id: parsedBody.preview_id || require('crypto').randomUUID(),
        summary: 'Signed extrinsic submitted to Portaldot RPC',
        status: response.status,
        tx_hash: txHash,
        created_at: new Date().toISOString()
      });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(response));
      return;
    }

    // Route: GET /history
    if (url.pathname === '/history' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(history));
      return;
    }

    // Route: GET /scheduled
    if (url.pathname === '/scheduled' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(scheduled));
      return;
    }

    // Route: POST /scheduled/:id
    const cancelMatch = url.pathname.match(/^\/scheduled\/([a-f0-9-]+)$/);
    if (cancelMatch && req.method === 'POST') {
      const id = cancelMatch[1];
      const initialLength = scheduled.length;
      scheduled = scheduled.filter(item => item.id !== id);

      if (scheduled.length < initialLength) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'cancelled', id: id }));
      } else {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'not found' }));
      }
      return;
    }

    // Not Found
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'not found' }));
  });
});

server.listen(PORT, () => {
  console.log(`POT Copilot Mock Backend listening on http://localhost:${PORT}`);
});
