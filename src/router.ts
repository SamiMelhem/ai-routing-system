export type ModelInfo = {
  name: string;
  contextWindow: number;
  costPerM?: number;
};

const cheapModels: ModelInfo[] = [
  { name: 'deepseek/deepseek-chat', contextWindow: 128000, costPerM: 0.001 },
  { name: 'openai/gpt-3.5-turbo', contextWindow: 16384, costPerM: 0.0005 },
];

const complexModels: ModelInfo[] = [
  { name: 'openai/o1-preview', contextWindow: 128000, costPerM: 0.015 },
  { name: 'anthropic/claude-3.5-sonnet', contextWindow: 200000, costPerM: 0.008 },
];

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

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

  /** Call the selected model via OpenRouter API */
  static async callModel(task: string, input: Record<string, any> = {}) {
    const model = this.selectModel(task);
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      throw new Error('OPENROUTER_API_KEY environment variable is not set');
    }

    const body = {
      model: model.name,
      messages: [{ role: 'user', content: task }],
      ...input,
    };

    const res = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://github.com/ai-routing-system',
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`OpenRouter API error ${res.status}: ${errorText}`);
    }

    return await res.json();
  }
}
