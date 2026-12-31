'use client';

import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { motion, useMotionValue, type MotionStyle } from 'framer-motion';
import { ArrowRight, Fingerprint, Heart, LockKey, Sparkle, StarFour } from '@phosphor-icons/react';
import Wordmark from '@/components/Wordmark';
import { STATUS_LABEL, STATUS_ORDER, STATUS_VAR } from '@/lib/statusLabels';
import { useMotionSafe } from '@/lib/motion';
import styles from './WelcomeCarousel.module.css';

function Layer({ children, speed, tilt = 0, className }: {
  children: ReactNode;
  speed: number;
  tilt?: number;
  className: string;
}) {
  return (
    <div className={`${styles.layer} ${className}`}
      style={{ '--speed': speed, '--tilt': `${tilt}deg` } as CSSProperties}>
      {children}
    </div>
  );
}

function Choices() {
  return <>
    <Layer speed={0.85} tilt={-7} className={styles.paper}>
      <Heart weight="duotone" size="1.6em" />
      {STATUS_ORDER.map((status, index) => (
        <div key={status} style={{ '--order': index } as CSSProperties} className="flex items-center gap-[.75em]">
          <span className="size-[.65em] rounded-full" style={{ background: STATUS_VAR[status] }} />
          {STATUS_LABEL[status]}
        </div>
      ))}
    </Layer>
    <Layer speed={1.4} tilt={10} className={styles.seal}><Sparkle weight="fill" size="1.5em" /></Layer>
  </>;
}

function Privacy() {
  return <>
    <Layer speed={0.8} className={styles.dial}>
      <div className={styles.ring} />
      <Fingerprint size="6em" weight="duotone" />
    </Layer>
    <Layer speed={1.45} tilt={9} className={styles.seal}><LockKey weight="fill" size="1.5em" /></Layer>
  </>;
}

function Comparison() {
  return <>
    <Layer speed={0.55} tilt={-8} className={styles.give}>
      <strong>Jij</strong>
      <span>Massage geven</span>
      <b>{STATUS_LABEL.yes}</b>
    </Layer>
    <Layer speed={1.35} tilt={7} className={styles.receive}>
      <strong>De ander</strong>
      <span>Massage krijgen</span>
      <b>{STATUS_LABEL.willing}</b>
    </Layer>
    <Layer speed={1} className={styles.overlap}>
      <Heart weight="fill" size="1.25em" />
    </Layer>
  </>;
}

const slides = [
  {
    title: 'Waar verlang jij naar?',
    body: 'Wat je graag doet. Wat je misschien wilt proberen. Wat je voor de ander zou doen. En waar je grens ligt.',
    Art: Choices, tint: 'var(--accent)',
  },
  {
    title: 'Leg jullie kaarten op tafel.',
    body: 'Vul elk je eigen profiel in. Vergelijk jullie antwoorden. Waar vinden jullie elkaar? Wat wil je nog vragen?',
    Art: Comparison, tint: 'var(--maybe)',
  },
  {
    title: 'Niet voor iedere pottenkijker.',
    body: 'Je antwoorden blijven op dit toestel, zonder account. Jij kiest wat je deelt, wanneer en met wie.',
    Art: Privacy, tint: 'var(--accent2)',
  },
];

const last = slides.length - 1;

export default function WelcomeCarousel({ onStart, onRestore }: {
  onStart: () => void;
  onRestore?: () => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const position = useMotionValue(0);
  const [page, setPage] = useState(0);
  const { reduced, tap } = useMotionSafe();

  function go(index: number) {
    const node = track.current;
    if (node) node.scrollTo({ left: index * node.clientWidth, behavior: reduced ? 'instant' : 'smooth' });
  }

  return (
    <motion.div role="dialog" aria-modal="true" aria-label="Welkom bij KinkSync"
      className="fixed inset-x-0 top-0 z-[500] isolate overflow-y-auto overflow-x-hidden"
      style={{ '--page': position } as MotionStyle}>
      {slides.map(({ tint, title }, i) => (
        <div key={title} className={styles.wash}
          style={{ '--tint': tint, opacity: i === 0 ? 1 : `clamp(0, var(--page) - ${i - 1}, 1)` } as CSSProperties} />
      ))}
      <div className={styles.column} onKeyDown={event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          go(page + (event.key === 'ArrowRight' ? 1 : -1));
        }
      }}>
        <header className="flex items-center justify-between px-[var(--page-gutter)]">
          <Wordmark className="text-3xl" />
          <button type="button" className="focus-ring min-h-11 px-2 text-sm font-semibold"
            aria-label="Sla de introductie over" disabled={page === last}
            style={{ opacity: 'clamp(0, (2 - var(--page)) * 2, 1)' }}
            onClick={() => go(last)}>Overslaan</button>
        </header>

        <div className="relative grid grid-rows-[1fr_auto] overflow-clip">
          <div className={styles.stage} aria-hidden="true">
            {slides.map(({ Art, title }, i) => (
              <div key={title} className={styles.slide} style={{ '--i': i } as CSSProperties}>
                <Layer speed={0.55} className={styles.orbit}><StarFour weight="fill" size="1.3em" /></Layer>
                <Art />
              </div>
            ))}
          </div>
          <div className="grid items-start px-[var(--page-gutter)] text-center" aria-live="polite" aria-atomic="true">
            {slides.map(({ title, body }, i) => (
              <div key={title} aria-hidden={page !== i} className={styles.copy} style={{ '--i': i } as CSSProperties}>
                <h1 className="serif-safe">{title}</h1>
                {i === 0 && <span className="sr-only">{STATUS_ORDER.map(status => STATUS_LABEL[status]).join(', ')}</span>}
                {i === 1 && <span className="sr-only">Bijvoorbeeld, jij geeft graag een massage en de ander krijgt er graag een.</span>}
                <p className="mx-auto mt-3 max-w-[22rem] leading-6">{body}</p>
              </div>
            ))}
          </div>
          <div ref={track} aria-hidden="true" tabIndex={-1}
            className={styles.track}
            data-testid="welcome-track"
            onScroll={({ currentTarget: node }) => {
              const offset = Math.min(last, Math.max(0, node.scrollLeft / node.clientWidth));
              position.set(reduced ? Math.round(offset) : offset);
              const settled = Math.round(offset);
              if (Math.abs(offset - settled) < 0.005) setPage(settled);
            }}>
            {slides.map(({ title }) => <div key={title} className="w-full shrink-0 snap-start" />)}
          </div>
        </div>

        <div className="flex flex-col items-center px-[var(--page-gutter)]">
          <div className="mb-2 flex" role="group" aria-label="Introductie">
            {slides.map(({ title }, i) => (
              <button type="button" key={title} aria-label={`Dia ${i + 1} van ${slides.length}`}
                aria-current={page === i ? 'step' : undefined} onClick={() => go(i)}
                className="focus-ring grid size-11 place-items-center">
                <span className={styles.dot} style={{ '--i': i } as CSSProperties} />
              </button>
            ))}
          </div>
          <motion.button type="button" whileTap={tap} className={`focus-ring ${styles.primary}`}
            aria-label={page === last ? 'Aan de slag' : page === 0 ? 'Begin' : 'Volgende'}
            onClick={() => page === last ? onStart() : go(page + 1)}>
            <span>{page === 0 ? 'Begin' : 'Volgende'} <ArrowRight aria-hidden="true" /></span>
            <span>Aan de slag <ArrowRight aria-hidden="true" /></span>
          </motion.button>
          {onRestore && <button type="button" onClick={onRestore}
            className="focus-ring mt-1 min-h-11 px-4 text-sm underline underline-offset-4">Back-up herstellen</button>}
        </div>
      </div>
    </motion.div>
  );
}
