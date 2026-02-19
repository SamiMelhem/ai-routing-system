import { loadDataset, listBenchmarks } from '../../CustomBench/src/data.ts';
import type { BenchmarkItem } from '../../CustomBench/src/types.ts';
import { writeFileSync, mkdirSync } from 'fs';
import { performance } from 'perf_hooks';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { createInterface } from 'readline';

export const OLLAMA_MODELS = [
  // Cloud models
  { name: 'gpt-oss:120b-cloud', category: 'cloud' },
  { name: 'gpt-oss:20b-cloud', category: 'cloud' },
  { name: 'deepseek-v3.1:671b-cloud', category: 'cloud' },
  { name: 'qwen3-coder:480b-cloud', category: 'cloud' },
  { name: 'qwen3-vl:235b-cloud', category: 'cloud' },
  { name: 'minimax-m2:cloud', category: 'cloud' },
  { name: 'glm-4.6:cloud', category: 'cloud' },
  // Local models
  { name: 'gpt-oss:120b', category: 'local' },
  { name: 'gpt-oss:20b', category: 'local' },
  { name: 'gemma3:27b', category: 'local' },
  { name: 'gemma3:12b', category: 'local' },
  { name: 'gemma3:4b', category: 'local' },
  { name: 'gemma3:1b', category: 'local' },
  { name: 'deepseek-r1:8b', category: 'local' },
  { name: 'qwen3-coder:30b', category: 'local' },
  { name: 'qwen3-vl:30b', category: 'local' },
  { name: 'qwen3-vl:8b', category: 'local' },
  { name: 'qwen3-vl:4b', category: 'local' },
  { name: 'qwen3:30b', category: 'local' },
  { name: 'qwen3:8b', category: 'local' },
  { name: 'qwen3:4b', category: 'local' },
  { name: 'glm-4.7-flash', category: 'local' },
] as const;

/** Resolve the CustomBench project root so loadDataset can find its benchmarks/ directory */
function getCustomBenchRoot(): string {
  const thisDir = dirname(fileURLToPath(import.meta.url));
  return resolve(thisDir, '../../CustomBench');
}

/** Prompt the user to select a model from the OLLAMA_MODELS list */
export async function selectModel(): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ask = (q: string) => new Promise<string>((res) => rl.question(q, res));

  const cloudModels = OLLAMA_MODELS.filter((m) => m.category === 'cloud');
  const localModels = OLLAMA_MODELS.filter((m) => m.category === 'local');

  console.log('\n  Available Ollama models:\n');
  console.log('  --- Cloud ---');
  let idx = 1;
  for (const m of cloudModels) {
    console.log(`  ${String(idx).padStart(3)}) ${m.name}`);
    idx++;
  }
  console.log('\n  --- Local ---');
  for (const m of localModels) {
    console.log(`  ${String(idx).padStart(3)}) ${m.name}`);
    idx++;
  }

  console.log('');
  const answer = await ask('  Select a model (number): ');
  rl.close();

  const num = parseInt(answer.trim(), 10);
  if (isNaN(num) || num < 1 || num > OLLAMA_MODELS.length) {
    throw new Error(`Invalid selection: ${answer.trim()}`);
  }

  return OLLAMA_MODELS[num - 1].name;
}

/** List available benchmarks from CustomBench */
export async function listAvailableBenchmarks() {
  const originalCwd = process.cwd();
  try {
    process.chdir(getCustomBenchRoot());
    const benchmarks = await listBenchmarks();
    console.log('\nAvailable benchmarks:\n');
    for (const b of benchmarks) {
      console.log(`  ${b.id.padEnd(22)} ${b.name} (${b.questionCount} questions)`);
      console.log(`  ${''.padEnd(22)} ${b.description}\n`);
    }
    if (benchmarks.length === 0) {
      console.log('  No benchmarks found.');
    }
  } finally {
    process.chdir(originalCwd);
  }
}

/** Run a CustomBench benchmark using a local Ollama model */
export async function runOllamaBench(
  benchmarkId: string,
  model: string,
  timeoutMs: number = 30000
) {
  // Change to CustomBench root so loadDataset can find benchmarks/
  const originalCwd = process.cwd();
  let items: BenchmarkItem[];
  try {
    process.chdir(getCustomBenchRoot());
    items = await loadDataset(benchmarkId);
  } finally {
    process.chdir(originalCwd);
  }

  console.log(`\nRunning ${items.length} questions against ${model}...\n`);

  const results = [];

  for (const item of items) {
    const start = performance.now();
    let answer: string;
    let error: string | undefined;

    try {
      answer = await askOllama(item.question, model, timeoutMs);
    } catch (e) {
      answer = '';
      error = String(e);
      console.log(`[${item.index + 1}/${items.length}] ⚠️ Error: ${error}`);
      results.push({
        index: item.index,
        question: item.question,
        expected: item.expectedAnswer,
        modelAnswer: answer,
        correct: false,
        error,
        durationMs: Math.round(performance.now() - start),
      });
      continue;
    }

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

  const correctCount = results.filter((r) => r.correct).length;
  const summary = {
    benchmarkId,
    model,
    total: items.length,
    correct: correctCount,
    accuracy: items.length > 0 ? correctCount / items.length : 0,
    timestamp: new Date().toISOString(),
  };

  const resultsDir = 'results';
  mkdirSync(resultsDir, { recursive: true });
  const out = { summary, results };
  const filename = `${resultsDir}/ollama-bench-${benchmarkId}-${model.replace(/[:/]/g, '-')}-${Date.now()}.json`;
  writeFileSync(filename, JSON.stringify(out, null, 2));

  console.log(`\n📊 Results: ${correctCount}/${items.length} correct (${(summary.accuracy * 100).toFixed(1)}%)`);
  console.log(`📁 Saved to ${filename}`);
}

/** Simple wrapper around Ollama /api/generate */
async function askOllama(prompt: string, model: string, timeoutMs: number): Promise<string> {
  const body = JSON.stringify({
    model,
    prompt,
    stream: false,
    options: { temperature: 0 },
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  const res = await fetch('http://localhost:11434/api/generate', {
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
