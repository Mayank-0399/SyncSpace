import { useEffect, useMemo, useState } from 'react';

export default function TypewriterHero() {
  const phrases = useMemo(
    () => ['Sync Space', 'Realtime Chat', 'Instant Splits', 'Live Workspace'],
    []
  );
  const [currentPhraseIndex, setCurrentPhraseIndex] = useState(0);
  const [text, setText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const currentFull = phrases[currentPhraseIndex];
    let speed = isDeleting ? 40 : 80;

    if (!isDeleting && text === currentFull) {
      speed = 2200; // Pause at end of word
    } else if (isDeleting && text === '') {
      setIsDeleting(false);
      setCurrentPhraseIndex((prev) => (prev + 1) % phrases.length);
      speed = 400; // Pause before typing next word
      return;
    }

    const timer = setTimeout(() => {
      if (!isDeleting) {
        if (text !== currentFull) {
          setText(currentFull.slice(0, text.length + 1));
        } else {
          setIsDeleting(true);
        }
      } else {
        setText(currentFull.slice(0, text.length - 1));
      }
    }, speed);

    return () => clearTimeout(timer);
  }, [text, isDeleting, currentPhraseIndex, phrases]);

  return (
    <span className="sync-type bg-gradient-to-r from-white via-cyan-100 to-[#8de0ff] bg-clip-text text-transparent">
      {text || '\u00A0'}
    </span>
  );
}

