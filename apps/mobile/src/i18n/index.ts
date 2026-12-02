import { defaultLanguage, type Language } from '@/domain/language';
import { en } from './en';
import { es, type Messages } from './es';

export type { Messages };

/** Typed as a full Record, so adding a language without a dictionary fails to compile. */
export const messages: Record<Language, Messages> = { es, en };

/** UI copy for the app's language. A hook so a language setting can come later without touching callers. */
export function useT(): Messages {
  return messages[defaultLanguage];
}
