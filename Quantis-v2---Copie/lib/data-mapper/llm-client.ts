/**
 * OpenAI LLM client for data mapper.
 */

import OpenAI from 'openai';

let _client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!_client) {
    const key = process.env.OPENAI_API_KEY;
    if (!key) {
      throw new Error('Missing credentials. Please set the OPENAI_API_KEY environment variable.');
    }
    _client = new OpenAI({ apiKey: key });
  }
  return _client;
}

const MODEL = process.env.OPENAI_MODEL ?? 'gpt-4-turbo-preview';
const TEMPERATURE = parseFloat(process.env.OPENAI_TEMPERATURE ?? '0.3');
const MAX_TOKENS = parseInt(process.env.OPENAI_MAX_TOKENS ?? '4000', 10);

export async function callLlm(
  prompt: string,
  options?: {
    systemMessage?: string;
    temperature?: number;
    maxTokens?: number;
    responseFormat?: { type: 'json_object' };
  }
): Promise<Record<string, unknown>> {
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [];
  if (options?.systemMessage) {
    messages.push({ role: 'system', content: options.systemMessage });
  }
  messages.push({ role: 'user', content: prompt });

  const maxToks = options?.maxTokens ?? MAX_TOKENS;
  const temp = options?.temperature ?? TEMPERATURE;

  const response = await getClient().chat.completions.create({
    model: MODEL,
    messages,
    temperature: temp,
    ...(maxToks > 0 ? { max_tokens: maxToks } : {}),
    ...(options?.responseFormat ? { response_format: options.responseFormat } : {}),
  });

  const content = response.choices[0]?.message?.content ?? '';
  if (options?.responseFormat?.type === 'json_object') {
    try {
      return JSON.parse(extractJson(content)) as Record<string, unknown>;
    } catch {
      return { content, error: 'Failed to parse JSON' };
    }
  }
  return { content };
}

function extractJson(text: string): string {
  let s = text.trim();
  if (s.startsWith('```json')) s = s.slice(7);
  else if (s.startsWith('```')) s = s.slice(3);
  if (s.endsWith('```')) s = s.slice(0, -3);
  s = s.trim();
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start !== -1 && end > start) return s.slice(start, end + 1);
  return s;
}
