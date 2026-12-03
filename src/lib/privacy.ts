// Shared, deterministic protection. The wallet itself never enters the AI request.
export const EMBG_MASK = "[ЕМБГ_ЗАШТИТЕН]";

export function sanitizeCitizenText(text: string): string {
  return text.replace(/\b\d{13}\b/g, EMBG_MASK);
}

export function sanitizeChatHistory<T extends { content: string }>(history: T[]): T[] {
  return history.map((turn) => ({ ...turn, content: sanitizeCitizenText(turn.content) }));
}