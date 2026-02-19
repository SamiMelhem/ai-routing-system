import { loadDataset } from '../../CustomBench/src/data.ts';
import { writeFileSync } from 'fs';
import { performance } from 'perf_hooks';
import { URL } from 'url';
// Using global fetch (Node ≥18) – no extra dependency needed

/** Run a CustomBench benchmark using a local Ollama model */
export async function runOllamaBench(
  benchmarkId: string,
  model: string,
  timeoutMs: number = 30000
) {
  console.log(`🔧 Loading benchmark ${benchmarkId}`);
  const items = await loadDataset(benchmarkId);

  const results = [];

  for (const item of items) {
    const start = performance.now();
    const answer = await askOllama(item.question, model, timeoutMs);
    const duration = Math.round(performance.now() - start);
    const correct = answer.trim().toLowerCase() === item.expectedAnswer.trim().toLowerCase();
    results.push({
      index: item.index,
      question: item.question,
      expected: item.expectedAnswer,
      modelAnswer: answer,
      correct,
      durationMs: duration,
    });
    console.log(`[${item.index + 1}/${items.length}] ${correct ? '✅' : '❌'} (${duration}ms)`);
  }

  const summary = {
    benchmarkId,
    model,
    total: items.length,
    correct: results.filter((r) => r.correct).length,
    accuracy: results.filter((r) => r.correct).length / items.length,
    timestamp: new Date().toISOString(),
  };

  const out = { summary, results };
  const filename = `ollama-bench-${benchmarkId}-${model.replace(/[:/]/g, '-')}-${Date.now()}.json`;
  writeFileSync(filename, JSON.stringify(out, null, 2));
  console.log(`📊 Benchmark saved to ${filename}`);
}

/** Simple wrapper around Ollama /api/generate */
async function askOllama(prompt: string, model: string, timeoutMs: number): Promise<string> {
  const url = new URL('http://localhost:11434/api/generate');
  const body = JSON.stringify({
    model,
    prompt,
    stream: false,
    options: { temperature: 0 },
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    signal: controller.signal,
  });
  clearTimeout(timeout);

  if (!res.ok) {
    throw new Error(`Ollama request failed: ${res.status} ${res.statusText}`);
  }

  const data = (await res.json()) as { response: string };
  return data.response.trim();
}
