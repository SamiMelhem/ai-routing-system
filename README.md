# AI Routing System

A **dynamic routing engine** that decides, on‑the‑fly, which LLM to invoke for a given task.

## Architecture
- **Vercel AI SDK** – low‑latency bridge to cheap models (e.g., `deepseek‑v3`).
- **OpenRouter** – access to higher‑tier models for complex reasoning (`o1‑preview`, `claude‑3.5‑sonnet`).
- **Routing logic** lives in `src/router.ts`. It inspects the incoming task, applies a tiny heuristic, and picks the *cheapest‑of‑cheapest* model for simple work or the most capable model for “deep‑thought” work (30 min reasoning).
- **Benchmarking / assessment** – `src/bench.ts` runs a suite of representative tasks, measures latency & (optionally) cost, and stores the results as a JSON vector. This vector can be fed back into the router to improve future model‑selection decisions.
- **CLI** – `ai-route` (see `src/cli.ts`) gives you a simple command‑line interface that can be invoked from any workflow, script, or UI.
- **Multi‑Agent extension** – the router can be wrapped by a *sub‑agent manager* (future folder `agents/`). Each sub‑agent implements a small, well‑defined capability (e.g., `pr‑reviewer`, `code‑generator`). The router selects both the model *and* the sub‑agent based on the same heuristic.

## Getting Started
```bash
# From the workspace root
cd projects/ai-routing-system
npm install            # installs @vercel/ai, openrouter, commander, typescript
npm run build          # compiles TS → dist/
npm link               # makes `ai-route` available globally (or use npx)
```

## Usage (CLI)
```bash
# Simple task – uses the cheap model
ai-route run "Add two numbers in JavaScript"

# Complex architectural design – routes to the deep‑thought model
ai-route run "Design a 30‑minute multi‑tenant SaaS architecture for a budgeting app"

# Run the benchmark suite (uses the custom‑bench placeholder)
ai-route bench
```

The benchmark writes a file like `bench-results-1708251234567.json` containing an array of `{task, model, durationMs}` entries. You can later feed this data into a vector store or simple statistical model to refine routing heuristics.

## Extending with Sub‑Agents
Create a folder `agents/` with a file per agent that exports a function `handle(task: string): Promise<any>`. Update `router.selectModel` to also return an `agentName` based on the same heuristic, then dynamically `import` the appropriate module and run it.

```ts
// Example entry in agents/pr-reviewer.ts
export async function handle(task: string) {
  // call the cheap model, then run Greptile style analysis …
}
```

The CLI can later be enhanced:
```bash
ai-route run --agent pr-review "Review the latest PR for security issues"
```

## License
MIT – feel free to adapt for your own stack.
