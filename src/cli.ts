import { Command } from 'commander';
import { Router } from './router.ts';
import { benchmark } from './bench.ts';
import { runOllamaBench, listAvailableBenchmarks, selectModel, OLLAMA_MODELS } from './ollamaBench.ts';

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
  .description('Run the internal benchmark suite')
  .action(async () => {
    await benchmark();
  });

program
  .command('benchmarks')
  .description('List available benchmarks from CustomBench')
  .action(async () => {
    await listAvailableBenchmarks();
  });

program
  .command('bench-ollama')
  .description('Run a CustomBench benchmark using an Ollama model')
  .argument('<benchmarkId>', 'ID of the benchmark (run "benchmarks" to see available)')
  .argument('[model]', 'Ollama model name (omit to select from menu)')
  .option('-t, --timeout <ms>', 'Request timeout in ms', '60000')
  .action(async (benchmarkId: string, model: string | undefined, opts: any) => {
    const selectedModel = model ?? await selectModel();
    const timeout = parseInt(opts.timeout, 10);
    await runOllamaBench(benchmarkId, selectedModel, timeout);
  });

program
  .command('models')
  .description('List available Ollama models')
  .action(() => {
    const cloud = OLLAMA_MODELS.filter((m) => m.category === 'cloud');
    const local = OLLAMA_MODELS.filter((m) => m.category === 'local');
    console.log('\n  Available Ollama models:\n');
    console.log('  --- Cloud ---');
    for (const m of cloud) console.log(`    ${m.name}`);
    console.log('\n  --- Local ---');
    for (const m of local) console.log(`    ${m.name}`);
    console.log('');
  });

await program.parseAsync(process.argv);
