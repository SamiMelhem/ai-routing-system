import { Router } from './router.ts';
import { writeFileSync, mkdirSync } from 'fs';
import { performance } from 'perf_hooks';

type Result = {
  task: string;
  model: string;
  durationMs: number;
};

export async function benchmark() {
  const tasks = [
    'Write a one‑line function that adds two numbers.',
    'Review the PR diff to find potential security issues.',
    'Design a 30‑minute architecture for a multi‑tenant SaaS budgeting app.',
  ];

  const results: Result[] = [];

  for (const task of tasks) {
    const start = performance.now();
    await Router.callModel(task, {});
    const end = performance.now();
    results.push({
      task,
      model: Router.selectModel(task).name,
      durationMs: Math.round(end - start),
    });
  }

  const out = {
    timestamp: new Date().toISOString(),
    results,
  };

  const resultsDir = 'results';
  mkdirSync(resultsDir, { recursive: true });
  const path = `${resultsDir}/bench-results-${Date.now()}.json`;
  writeFileSync(path, JSON.stringify(out, null, 2));
  console.log(`Benchmark saved to ${path}`);
}
