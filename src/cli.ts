import { Command } from 'commander';
import { Router } from './router.js';
import { benchmark } from './bench.js';
import { runOllamaBench } from './ollamaBench.js';

const program = new Command();

program
  .name('ai-route')
  .description('CLI for the AI Routing System')
  .version('0.1.0');

program
  .command('run')
  .description('Send a task to the routing engine')
  .argument('<task>', 'Task description')
  .option('-i, --input <json>', 'Optional JSON input for the model')
  .action(async (task: string, options: any) => {
    const input = options.input ? JSON.parse(options.input) : {};
    const res = await Router.callModel(task, input);
    console.log(JSON.stringify(res, null, 2));
  });

program
  .command('bench')
  .description('Run the benchmark suite (uses custom bench)')
  .action(async () => {
    await benchmark();
  });

program
  .command('bench-ollama')
  .description('Run a CustomBench benchmark using a local Ollama model')
  .argument('<benchmarkId>', 'ID of the benchmark to run')
  .argument('<model>', 'Ollama model name (e.g., llama3:8b)')
  .option('-t, --timeout <ms>', 'Request timeout in ms', '30000')
  .action(async (benchmarkId: string, model: string, opts: any) => {
    const timeout = parseInt(opts.timeout, 10);
    await runOllamaBench(benchmarkId, model, timeout);
  });

await program.parseAsync(process.argv);
