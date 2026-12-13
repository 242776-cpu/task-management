import {
  BadGatewayException,
  GatewayTimeoutException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Groq from 'groq-sdk';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface GroqCompletionResult {
  content: string;
  model: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  } | null;
}

@Injectable()
export class GroqService {
  private readonly logger = new Logger(GroqService.name);
  private readonly client: Groq | null = null;
  private readonly model: string;
  private readonly timeoutMs: number;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('GROQ_API_KEY')?.trim();
    this.model = this.configService.get<string>('GROQ_MODEL')?.trim() || 'qwen/qwen3.8-27b';
    this.timeoutMs = Number(this.configService.get<string>('GROQ_TIMEOUT_MS')) || 20000;

    if (apiKey) {
      this.client = new Groq({ apiKey, timeout: this.timeoutMs, maxRetries: 1 });
    }
  }

  private ensureClient(): Groq {
    if (!this.client) {
      throw new ServiceUnavailableException(
        'Groq AI is not configured. Please set GROQ_API_KEY in backend/.env and restart the server.',
      );
    }
    return this.client;
  }

  async chatCompletion(
    messages: ChatMessage[],
    options?: { temperature?: number; maxTokens?: number; jsonMode?: boolean },
  ): Promise<GroqCompletionResult> {
    const client = this.ensureClient();

    try {
      const response = await client.chat.completions.create({
        model: this.model,
        messages,
        temperature: options?.temperature ?? 0.2,
        max_tokens: options?.maxTokens ?? 1200,
        ...(options?.jsonMode ? { response_format: { type: 'json_object' } } : {}),
      });

      let content = response.choices?.[0]?.message?.content?.trim() || '';
      content = content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
      if (!content) {
        throw new BadGatewayException('Groq AI returned an empty response. Please try again.');
      }

      return {
        content,
        model: response.model || this.model,
        usage: response.usage
          ? {
              promptTokens: response.usage.prompt_tokens ?? 0,
              completionTokens: response.usage.completion_tokens ?? 0,
              totalTokens: response.usage.total_tokens ?? 0,
            }
          : null,
      };
    } catch (error: any) {
      if (error instanceof HttpException) {
        throw error;
      }

      const status = error?.status ?? error?.statusCode;
      const errName = error?.name || '';
      const errMsg = error?.message || '';

      if (status === 429) {
        this.logger.warn('Groq API rate limit reached');
        throw new HttpException(
          'Groq API rate limit reached. Please wait a few seconds and try again.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      if (status === 401 || status === 403) {
        this.logger.error('Groq API authentication failed');
        throw new ServiceUnavailableException(
          'Groq API authentication failed. Please check GROQ_API_KEY configuration.',
        );
      }

      if (errName.includes('Timeout') || errMsg.toLowerCase().includes('timed out')) {
        this.logger.warn('Groq API request timed out');
        throw new GatewayTimeoutException('Groq AI request timed out. Please try again.');
      }

      this.logger.error(`Groq API error (status=${status ?? 'unknown'}): ${errMsg}`);
      throw new BadGatewayException('Groq AI service is temporarily unavailable. Please try again.');
    }
  }

  async jsonCompletion<T>(
    messages: ChatMessage[],
    options?: { temperature?: number; maxTokens?: number },
  ): Promise<{ data: T; model: string; usage: GroqCompletionResult['usage'] }> {
    const result = await this.chatCompletion(messages, {
      temperature: options?.temperature ?? 0.2,
      maxTokens: Math.max(options?.maxTokens ?? 2500, 2500),
      jsonMode: false,
    });

    let cleaned = result.content.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    }
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      cleaned = cleaned.slice(firstBrace, lastBrace + 1);
    }

    try {
      const parsed = JSON.parse(cleaned) as T;
      return { data: parsed, model: result.model, usage: result.usage };
    } catch {
      this.logger.warn('Groq returned invalid JSON payload');
      throw new BadGatewayException('AI returned an invalid structured response. Please try again.');
    }
  }
}
