export type ModelInfo = {
  name: string;
  provider: 'vercel' | 'openrouter';
  contextWindow: number;
  costPerM?: number;
};

const cheapModels: ModelInfo[] = [
  { name: 'deepseek-v3', provider: 'vercel', contextWindow: 128000, costPerM: 0.001 },
  { name: 'gpt-3.5-turbo', provider: 'openrouter', contextWindow: 16384, costPerM: 0.0005 },
];

const complexModels: ModelInfo[] = [
  { name: 'o1-preview', provider: 'openrouter', contextWindow: 128000, costPerM: 0.015 },
  { name: 'claude-3.5-sonnet', provider: 'openrouter', contextWindow: 200000, costPerM: 0.008 },
];

export class Router {
  /** Simple heuristic: look for keywords that indicate deep reasoning */
  private static needsDeep(task: string): boolean {
    const lower = task.toLowerCase();
    return /design|architecture|deep|thought|30\s*min|reason|plan/.test(lower);
  }

  /** Choose a model based on the heuristic */
  static selectModel(task: string): ModelInfo {
    return this.needsDeep(task) ? complexModels[0] : cheapModels[0];
  }

  /** Call the selected model via the appropriate SDK */
  static async callModel(task: string, input: Record<string, any> = {}) {
    const model = this.selectModel(task);
    if (model.provider === 'vercel') {
      const { OpenAIClient } = await import('@vercel/ai');
      const client = new OpenAIClient({ model: model.name });
      return await client.chat.completions.create({
        model: model.name,
        messages: [{ role: 'user', content: task }],
        ...input,
      });
    } else {
      const { OpenRouter } = await import('openrouter');
      const client = new OpenRouter({ model: model.name });
      return await client.chat.completions.create({
        model: model.name,
        messages: [{ role: 'user', content: task }],
        ...input,
      });
    }
  }
}
