import { useCallback, useEffect, useRef, useState } from 'react';

// Voice answers using the browser's built-in Web Speech API (free, no server involved).
// Works in Chrome and Edge. `onText` receives each finished sentence so the page can append it to the answer box.
export function useSpeech(onText) {
  const Recognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
  const ref = useRef(null);
  const handler = useRef(onText);
  const [listening, setListening] = useState(false);

  useEffect(() => {
    handler.current = onText;
  }, [onText]);

  const stop = useCallback(() => {
    ref.current?.stop();
    setListening(false);
  }, []);

  const start = useCallback(() => {
    if (!Recognition) return;
    const rec = new Recognition();
    rec.lang = 'en-IN';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) handler.current(event.results[i][0].transcript.trim());
      }
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
    ref.current = rec;
    setListening(true);
  }, [Recognition]);

  useEffect(() => () => ref.current?.stop(), []);

  return { supported: Boolean(Recognition), listening, start, stop };
}
