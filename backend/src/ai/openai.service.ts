import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { AI_TOOLS } from './ai.constants';
import {
  buildFinalReplyPrompt,
  buildFocusedReplyPrompt,
  buildSystemPrompt,
} from './prompt-builder';

export interface ChatModelMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  tool_calls?: Array<{
    function: { name: string; arguments: Record<string, unknown> };
  }>;
}

/** Fast, strong Arabic + native tool calling. Override with OPENAI_MODEL. */
export const OPENAI_MODELS = ['gpt-4.1-mini', 'gpt-4.1', 'gpt-4o-mini'] as const;

const REQUEST_TIMEOUT_MS = 45000;

@Injectable()
export class OpenAiService {
  private readonly logger = new Logger(OpenAiService.name);
  private readonly apiKey: string;
  private readonly defaultModel: string;

  constructor(private config: ConfigService) {
    this.apiKey = config.get('OPENAI_API_KEY', '').trim();
    const configured = config.get('OPENAI_MODEL', 'gpt-4.1-mini').trim();
    this.defaultModel = (OPENAI_MODELS as readonly string[]).includes(configured)
      ? configured
      : 'gpt-4.1-mini';
  }

  resolveModel(model?: string) {
    const value = model?.trim();
    if (value && (OPENAI_MODELS as readonly string[]).includes(value)) {
      return value;
    }
    return this.defaultModel;
  }

  async listModels(): Promise<{
    ok: boolean;
    models: string[];
    current: string;
  }> {
    return {
      ok: this.apiKey.length > 0,
      models: [...OPENAI_MODELS],
      current: this.defaultModel,
    };
  }

  async chat(
    messages: ChatModelMessage[],
    model?: string,
    signal?: AbortSignal,
  ): Promise<ChatModelMessage> {
    const selectedModel = this.resolveModel(model);
    const today = new Date().toISOString().split('T')[0];
    const data = await this.complete(
      selectedModel,
      [{ role: 'system', content: buildSystemPrompt(today) }, ...messages],
      AI_TOOLS,
      signal,
    );
    const message = data.choices?.[0]?.message;
    const toolCalls = (message?.tool_calls ?? [])
      .map((call) => {
        const name = call.function?.name;
        if (!name) return null;
        return {
          function: {
            name,
            arguments: parseArgs(call.function?.arguments),
          },
        };
      })
      .filter((c): c is NonNullable<typeof c> => c !== null);

    if (toolCalls.length) {
      this.logger.log(`OpenAI chose tool: ${toolCalls[0].function.name}`);
    }

    return {
      role: 'assistant',
      content: message?.content ?? '',
      ...(toolCalls.length ? { tool_calls: toolCalls } : {}),
    };
  }

  async generateFinalReply(
    userMessage: string,
    toolName: string,
    toolResult: unknown,
    model?: string,
    focused = false,
  ) {
    const selectedModel = this.resolveModel(model);
    const data = await this.complete(selectedModel, [
      {
        role: 'system',
        content: focused ? buildFocusedReplyPrompt() : buildFinalReplyPrompt(),
      },
      {
        role: 'user',
        content: `طلب المستخدم: ${userMessage}\n\nالعملية: ${toolName}\n\nالنتيجة:\n${JSON.stringify(toolResult, null, 2)}`,
      },
    ]);
    return data.choices?.[0]?.message?.content?.trim() || 'تم تنفيذ العملية بنجاح.';
  }

  async checkHealth() {
    const listed = await this.listModels();
    return {
      ok: listed.ok,
      models: listed.models.map((name) => ({ name })),
      current: listed.current,
    };
  }

  private async complete(
    model: string,
    messages: ChatModelMessage[],
    tools?: typeof AI_TOOLS,
    signal?: AbortSignal,
  ) {
    if (!this.apiKey) {
      throw new Error('مفتاح OpenAI غير موجود في إعدادات الخادم');
    }
    try {
      const { data } = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model,
          messages,
          ...(tools ? { tools, tool_choice: 'auto' } : {}),
          temperature: 0.1,
        },
        {
          timeout: REQUEST_TIMEOUT_MS,
          signal,
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        },
      );
      return data as {
        choices?: Array<{
          message?: {
            content?: string | null;
            tool_calls?: Array<{
              function?: { name?: string; arguments?: string };
            }>;
          };
        }>;
      };
    } catch (error) {
      if (signal?.aborted) throw error;
      const detail = axios.isAxiosError(error)
        ? (error.response?.data as { error?: { message?: string } } | undefined)
            ?.error?.message
        : undefined;
      this.logger.warn(`OpenAI request failed: ${detail ?? error}`);
      throw new Error(detail || 'تعذر الاتصال بـ OpenAI');
    }
  }
}

function parseArgs(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return {};
    }
  }
  return {};
}
