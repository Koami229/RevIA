import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

app.use(express.json());

// --- Security Middleware (Simulated "Lobster Trap" / Track 1) ---
const securityGuard = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const { prompt, content } = req.body;
  const data = (prompt || '') + (content || '');
  
  const piiPatterns = [
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/, // simple email
    /\b\d{3}-\d{2}-\d{4}\b/, // SSN style
    /\b\d{4}-\d{4}-\d{4}-\d{4}\b/ // Credit card style
  ];

  const violations: string[] = [];
  piiPatterns.forEach(pattern => {
    if (pattern.test(data)) {
      violations.push(`Potential PII detected: ${pattern.toString()}`);
    }
  });

  // Inject audit results into request for the frontend to display
  (req as any).securityAudit = {
    timestamp: new Date().toISOString(),
    violations,
    status: violations.length > 0 ? 'WARNING' : 'PASSED',
    score: violations.length > 0 ? 30 : 100 // Risk score
  };

  next();
};

// --- API Routes ---

app.post('/api/analyze', securityGuard, async (req, res) => {
  try {
    const { content, mode } = req.body;
    
    const systemInstructions = {
      compliance: "Analyze this document for corporate compliance. Identify missing clauses, risky language, and regulatory alignment. Return JSON with 'risks' (array of {category, impact, description}) and 'summary' (string).",
      security: "Analyze this document for data security risks. Identify PII exposure, access control gaps, and leak vulnerabilities. Return JSON with 'vulnerabilities' (array of {severity, location, detail}) and 'summary' (string).",
      general: "Analyze this document and provide a high-level executive summary and key takeaways."
    };

    const instruction = systemInstructions[mode as keyof typeof systemInstructions] || systemInstructions.general;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          role: 'user',
          parts: [
            { text: instruction },
            { text: `Document Content:\n${content}` }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json"
      }
    });

    const analysisText = response.text || '{}';
    // Remove potential markdown code blocks if the model included them despite the mime type
    const cleanedJson = analysisText.replace(/```json\n|```/g, '').trim();

    res.json({
      analysis: JSON.parse(cleanedJson),
      securityAudit: (req as any).securityAudit
    });
  } catch (error: any) {
    console.error('Gemini Error:', error);
    res.status(500).json({ error: 'Failed to analyze document', details: error.message });
  }
});

app.post('/api/chat', securityGuard, async (req, res) => {
  try {
    const { messages, documentContext } = req.body;
    
    // Ensure alternating roles and starting with user
    // chatContents should be [user(context), model(ack), user, model, ...]
    const chatContents = [];
    
    if (documentContext) {
      chatContents.push({
        role: 'user',
        parts: [{ text: `CONTEXT DOCUMENT:\n${documentContext}\n\nPlease keep this context in mind for our entire conversation. ACKNOWLEDGE this document and ask me how I would like to proceed.` }]
      });
      // We don't need a fake model response here if we pass the whole history
      // Actually, if 'messages' already has the conversation, we should just merge them properly.
    }

    // Merge messages, ensuring we don't have consecutive same roles
    messages.forEach((msg: any) => {
      const lastMsg = chatContents[chatContents.length - 1];
      if (lastMsg && lastMsg.role === msg.role) {
        // If same role, merge parts instead of adding new message (or skip)
        lastMsg.parts.push(...msg.parts);
      } else {
        chatContents.push(msg);
      }
    });

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: chatContents,
      config: {
        systemInstruction: "You are a senior enterprise consultant helping a user understand a document. Be concise and professional."
      }
    });

    res.json({
      reply: response.text,
      securityAudit: (req as any).securityAudit
    });
  } catch (error: any) {
    console.error('Chat Error:', error);
    res.status(500).json({ error: 'Chat failed' });
  }
});

// --- Server Setup ---

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
