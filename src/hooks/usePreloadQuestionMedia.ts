import { useEffect } from 'react';
import type { SanitizedQuestion } from '../types/quiz';

/**
 * Preloads the active question's image assets as soon as the question enters
 * COUNTDOWN (3 seconds before READING displays it) so posters, scene stills,
 * and portraits appear instantaneously with zero pop-in.
 */
export function usePreloadQuestionMedia(question: SanitizedQuestion | null | undefined) {
  useEffect(() => {
    if (!question) return;

    const urls: string[] = [];
    if (question.media?.type === 'picture' && question.media.imageUrl) {
      urls.push(question.media.imageUrl);
    }
    if (question.characterMovieData?.imageUrl) {
      urls.push(question.characterMovieData.imageUrl);
    }
    if (question.inCharacterData?.portraitUrl) {
      urls.push(question.inCharacterData.portraitUrl);
    }
    if (question.matchData?.actors) {
      for (const actor of question.matchData.actors) {
        if (actor.portraitUrl) {
          urls.push(actor.portraitUrl);
        }
      }
    }

    if (urls.length === 0) return;

    const preloaded: HTMLImageElement[] = [];
    for (const url of urls) {
      const img = new Image();
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.src = url;
      preloaded.push(img);
    }

    return () => {
      preloaded.length = 0;
    };
  }, [question?.id, question?.index]);
}
