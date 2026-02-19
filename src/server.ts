import express from 'express';
import { Router as RoutingEngine } from './router.ts';
const app = express();
app.use(express.json());

// Serve a tiny HTML page with a button
app.get('/', (req, res) => {
  res.send(`
    <!doctype html>
    <html lang="en">
    <head><meta charset="utf-8"><title>AI Routing</title></head>
    <body style="font-family:Arial,Helvetica,sans-serif;display:flex;flex-direction:column;align-items:center;margin-top:50px;">
      <h2>AI Routing System</h2>
      <textarea id="task" rows="4" cols="60" placeholder="Enter your task here..."></textarea><br/>
      <button id="run" style="margin-top:10px;padding:8px 16px;">Run Routing</button>
      <pre id="output" style="margin-top:20px;width:80%;background:#f0f0f0;padding:10px;white-space:pre-wrap;word-break:break-all;"></pre>
      <script>
        const btn = document.getElementById('run');
        const txt = document.getElementById('task');
        const out = document.getElementById('output');
        btn.onclick = async () => {
          out.textContent = 'Running...';
          try {
            const resp = await fetch('/run', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ task: txt.value })
            });
            const data = await resp.json();
            out.textContent = JSON.stringify(data, null, 2);
          } catch (e) {
            out.textContent = 'Error: ' + e;
          }
        };
      </script>
    </body>
    </html>
  `);
});

// Endpoint that actually calls the routing engine
app.post('/run', async (req, res) => {
  const { task } = req.body;
  if (!task) {
    return res.status(400).json({ error: 'task missing' });
  }
  try {
    const result = await RoutingEngine.callModel(task, {});
    res.json({ task, model: RoutingEngine.selectModel(task).name, result });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

const PORT = process.env.PORT || 3003;
app.listen(PORT, () => {
  console.log(`AI Routing UI listening on http://localhost:${PORT}`);
});

export default app;
