'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Fingerprint,
  HeartBreak,
  Lock,
  ShieldWarning,
} from '@phosphor-icons/react';
import { useStore } from '@/lib/store';
import WelcomeCarousel from './WelcomeCarousel';
import TurnDial from '@/components/onboarding/TurnDial';
import { hashPin } from '@/lib/crypto';
import { isPlatformAuthenticatorAvailable, registerBiometric } from '@/lib/webauthn';
import { useMotionSafe, STAGGER_CHILDREN, fadeUp, SHAKE_ANIM } from '@/lib/motion';

interface OnboardingProps {
  onComplete: () => void;
  onRestore?: () => void;
}

const PIN_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];
const PIN_LENGTH = 4;
const SETUP_STEPS = 3;
type LockSub = 'intro' | 'pin1' | 'pin2' | 'biometric';
const childV = fadeUp(10);

const primaryButton: React.CSSProperties = {
  background: 'linear-gradient(135deg, var(--accent), var(--accent2))',
  color: 'var(--on-accent)',
  fontWeight: 650,
};

export default function Onboarding({ onComplete, onRestore }: OnboardingProps) {
  const t = useMotionSafe();
  const [step, setStep] = useState(0);
  const [lockout, setLockout] = useState(false);
  const [restoreRequested, setRestoreRequested] = useState(false);
  const [lockSub, setLockSub] = useState<LockSub>('intro');
  const [pin1, setPin1] = useState<string[]>([]);
  const [pin2, setPin2] = useState<string[]>([]);
  const [shake, setShake] = useState(false);
  const [bioAvailable, setBioAvailable] = useState(false);
  const [bioLoading, setBioLoading] = useState(false);
  const [bioError, setBioError] = useState<string | null>(null);

  const setAppLockPin = useStore((s) => s.setAppLockPin);
  const enableBiometric = useStore((s) => s.enableBiometric);

  useEffect(() => {
    isPlatformAuthenticatorAvailable().then(setBioAvailable);
  }, []);

  const advance = useCallback(() => setStep((current) => current + 1), []);

  async function handlePinKey(key: string) {
    const active = lockSub === 'pin1' ? pin1 : pin2;
    const setActive = lockSub === 'pin1' ? setPin1 : setPin2;

    if (key === '⌫') {
      setActive((digits) => digits.slice(0, -1));
      return;
    }
    if (active.length >= PIN_LENGTH) return;

    const next = [...active, key];
    setActive(next);
    if (next.length < PIN_LENGTH) return;

    if (lockSub === 'pin1') {
      setLockSub('pin2');
      return;
    }

    if (next.join('') !== pin1.join('')) {
      setShake(true);
      window.setTimeout(() => {
        setShake(false);
        setPin1([]);
        setPin2([]);
        setLockSub('pin1');
      }, 500);
      return;
    }

    const hash = await hashPin(next.join(''));
    sessionStorage.setItem('app_unlocked', '1');
    setAppLockPin(hash);

    if (bioAvailable) setLockSub('biometric');
    else advance();
  }

  async function handleEnableBio() {
    setBioLoading(true);
    setBioError(null);
    try {
      const credId = await registerBiometric();
      enableBiometric(credId);
      advance();
    } catch {
      setBioError('Registratie mislukt.\nJe kunt biometrie later inschakelen via Instellingen.');
      setBioLoading(false);
    }
  }

  if (step === 0) {
    return (
      <WelcomeCarousel
        onStart={advance}
        onRestore={onRestore && (() => { setRestoreRequested(true); advance(); })}
      />
    );
  }

  const currentDigits = lockSub === 'pin1' ? pin1 : pin2;
  const barKey = step === 2 ? lockSub : String(step);
  const denseSlide = step === 2 && lockSub === 'intro';

  return (
    <div
      className="fixed inset-x-0 top-0 z-[500] grid h-[100dvh] min-h-0 grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden"
      style={{ background: 'var(--bg)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Welkom bij KinkSync"
    >
      {lockout ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={t.fast}
          className="absolute inset-0 z-10 flex flex-col items-center justify-center px-8 text-center"
          style={{ background: 'var(--bg)' }}
        >
          <HeartBreak size={38} aria-hidden="true" style={{ color: 'var(--text2)' }} />
          <h2
            className="serif-safe mt-6 text-[clamp(2.05rem,9vw,2.25rem)] leading-tight"
            style={{ fontFamily: "var(--font-display, Georgia, serif)", fontWeight: 500 }}
          >
            Kom terug als je 18 bent.
          </h2>
          <p className="mt-5 text-base leading-7" style={{ color: 'var(--text2)' }}>
            KinkSync is alleen voor volwassenen.
          </p>
        </motion.div>
      ) : (
        <>
          <div className="shrink-0 px-5 pt-[max(1rem,env(safe-area-inset-top))]">
            <div className="mx-auto flex max-w-sm items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--text2)' }}>
                KinkSync
              </span>
              <span className="text-sm tabular-nums" style={{ color: 'var(--text2)' }}>
                {restoreRequested ? 'Back-up herstellen' : `${step} / ${SETUP_STEPS}`}
              </span>
            </div>
            {!restoreRequested && <div className="mx-auto mt-[clamp(0.75rem,2dvh,1rem)] grid max-w-sm grid-cols-3 gap-1.5" aria-hidden="true">
              {Array.from({ length: SETUP_STEPS }, (_, index) => (
                <div
                  key={index}
                  className="h-1 rounded-full transition-colors"
                  style={{ background: index < step ? 'var(--accent)' : 'var(--surface3)' }}
                />
              ))}
            </div>}
          </div>

          <div
            className={`min-h-0 overflow-y-auto overscroll-contain px-5 pb-[clamp(1.5rem,4dvh,2.5rem)] ${denseSlide ? 'pt-[clamp(1rem,2.5dvh,1.5rem)]' : 'pt-[clamp(1.5rem,4dvh,2.5rem)]'}`}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={t.enter}
                className="mx-auto w-full max-w-sm"
              >
                <motion.div variants={STAGGER_CHILDREN} initial="hidden" animate="show" className="w-full">
                  {step === 1 && <AgeGate />}
                  {step === 2 && lockSub === 'intro' && <Privacy bioAvailable={bioAvailable} />}
                  {step === 2 && lockSub === 'biometric' && <Biometric bioError={bioError} />}
                  {step === 2 && (lockSub === 'pin1' || lockSub === 'pin2') && (
                    <Pin sub={lockSub} digits={currentDigits} shake={shake} onKey={handlePinKey} />
                  )}
                  {step === 3 && <Finale onComplete={onComplete} />}
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>

          <AnimatePresence initial={false}>
            {step !== 3 && (
              <motion.div
                key="onboarding-action-row"
                initial={{ opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={t.fast}
                className="relative z-10 shrink-0 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[clamp(0.5rem,1.6dvh,0.75rem)]"
                style={{ background: 'var(--bg)' }}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={barKey}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={t.fast}
                    className="mx-auto flex w-full max-w-sm flex-col gap-2.5"
                  >
                    {step === 1 && (
                      <>
                        <Action primary onClick={restoreRequested && onRestore ? onRestore : advance}>Ik ben 18+</Action>
                        <Action onClick={() => setLockout(true)}>Ik ben jonger</Action>
                      </>
                    )}
                    {step === 2 && lockSub === 'intro' && (
                      <>
                        <Action primary onClick={() => setLockSub('pin1')}>PIN instellen</Action>
                        <Action onClick={advance}>Niet nu</Action>
                      </>
                    )}
                    {step === 2 && (lockSub === 'pin1' || lockSub === 'pin2') && (
                      <Action onClick={() => { setPin1([]); setPin2([]); setLockSub('intro'); }}>
                        <ArrowLeft size={17} aria-hidden="true" /> Terug
                      </Action>
                    )}
                    {step === 2 && lockSub === 'biometric' && (
                      <>
                        <Action primary onClick={handleEnableBio} disabled={bioLoading}>
                          {bioLoading ? 'Even wachten…' : 'Biometrie inschakelen'}
                        </Action>
                        <Action onClick={advance}>Alleen PIN</Action>
                      </>
                    )}
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}

function Action({ children, onClick, primary = false, disabled = false, ariaLabel }: {
  children: React.ReactNode;
  onClick: () => void;
  primary?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  const t = useMotionSafe();

  return (
    <motion.button
      whileTap={disabled ? undefined : t.tap}
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className="focus-ring flex min-h-[clamp(3rem,6.2dvh,3.25rem)] w-full items-center justify-center gap-2 rounded-full border px-5 text-base transition-opacity disabled:cursor-default disabled:opacity-50"
      style={primary
        ? { ...primaryButton, borderColor: 'transparent' }
        : { background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text2)' }}
    >
      {children}
    </motion.button>
  );
}

function IconBadge({ children, bordered = false }: { children: React.ReactNode; bordered?: boolean }) {
  return (
    <motion.div
      variants={childV}
      className="mb-[clamp(1.15rem,2.8dvh,1.5rem)] flex h-[clamp(2.75rem,6dvh,3rem)] w-[clamp(2.75rem,6dvh,3rem)] items-center justify-center rounded-[1.05rem] border"
      style={{
        background: 'color-mix(in srgb, var(--accent) 9%, var(--surface2))',
        borderColor: bordered ? 'var(--border-accent)' : 'color-mix(in srgb, var(--accent) 16%, var(--border))',
        color: 'var(--accent)',
        boxShadow: 'inset 0 1px 0 color-mix(in srgb, white 6%, transparent)',
      }}
    >
      {children}
    </motion.div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <motion.p
      variants={childV}
      className="flex w-fit min-h-5 items-center gap-2 text-[0.8125rem] font-semibold uppercase tracking-[0.16em]"
      style={{ color: 'var(--accent)' }}
    >
      <span className="h-px w-4 flex-none" aria-hidden="true" style={{ background: 'var(--accent)' }} />
      <span>{children}</span>
    </motion.p>
  );
}

function Title({ children, compact = false, stableTwoLines = false }: { children: React.ReactNode; compact?: boolean; stableTwoLines?: boolean }) {
  return (
    <motion.div variants={childV} className={stableTwoLines ? 'min-h-[5.75rem]' : undefined}>
      <h2
        className={`serif-safe ${stableTwoLines ? 'leading-[1.12]' : 'leading-[1.05]'} ${compact ? 'text-[clamp(2rem,8.4vw,2.15rem)]' : 'text-[clamp(2.05rem,9vw,2.25rem)]'}`}
        style={{
          marginTop: 'clamp(0.875rem, 2.2dvh, 1.25rem)',
          fontFamily: "var(--font-display, Georgia, serif)",
          fontWeight: 500,
        }}
      >
        {children}
      </h2>
    </motion.div>
  );
}

function AgeGate() {
  return (
    <div className="pt-[clamp(0.75rem,2.5dvh,1.25rem)]">
      <IconBadge><ShieldWarning size={24} weight="duotone" aria-hidden="true" /></IconBadge>
      <Eyebrow>Voor we beginnen</Eyebrow>
      <Title>18+?</Title>
      <motion.p variants={childV} className="mt-[clamp(1.5rem,3.5dvh,1.75rem)] text-lg leading-8" style={{ color: 'var(--text2)' }}>KinkSync gaat openlijk over BDSM, seks, fantasieën, verlangens en grenzen.</motion.p>
      <motion.p variants={childV} className="mt-5 text-base leading-7" style={{ color: 'var(--text2)' }}>Een match is nooit automatisch toestemming. Bespreek samen wat je allebei wilt.</motion.p>
      <motion.p variants={childV} className="mt-5 text-base font-semibold leading-7">Je moet wel 18 of ouder zijn.</motion.p>
    </div>
  );
}

function Privacy({ bioAvailable }: { bioAvailable: boolean }) {
  return (
    <div className="pt-[clamp(0.75rem,2.5dvh,1.25rem)]">
      <IconBadge><Lock size={24} weight="duotone" aria-hidden="true" /></IconBadge>
      <Eyebrow>Appslot</Eyebrow>
      <Title compact>Een PIN erop?</Title>
      <motion.p variants={childV} className="mt-5 text-lg leading-8" style={{ color: 'var(--text2)' }}>
        Met vier cijfers hou je nieuwsgierige vingers buiten.
        {bioAvailable && ' Daarna kun je ook gezichtsherkenning of je vingerafdruk gebruiken.'}
      </motion.p>
      <motion.p variants={childV} className="mt-5 text-base leading-7">Dat kan ook later via Instellingen.</motion.p>
    </div>
  );
}

function Pin({ sub, digits, shake, onKey }: { sub: 'pin1' | 'pin2'; digits: string[]; shake: boolean; onKey: (key: string) => void }) {
  const t = useMotionSafe();

  return (
    <div className="mx-auto max-w-[19rem] pt-[clamp(0.75rem,2dvh,1rem)] text-center">
      <Title compact stableTwoLines>{sub === 'pin1' ? 'Hou nieuwsgierige vingers buiten.' : 'Nog één keer.'}</Title>
      <motion.p
        variants={childV}
        data-testid="onboarding-pin-copy"
        className="mt-4 flex min-h-14 items-start justify-center px-1 text-base leading-7"
        style={{ color: 'var(--text2)' }}
      >
        {sub === 'pin1' ? <>Vier cijfers.<br />Hou ze voor jezelf.</> : 'Dezelfde vier cijfers.'}
      </motion.p>
      <motion.div variants={childV} animate={shake && !t.reduced ? { x: [0, -8, 8, -6, 6, 0] } : undefined} transition={shake && !t.reduced ? SHAKE_ANIM : t.fast} className="my-[clamp(1.25rem,3dvh,1.5rem)] flex justify-center gap-4">
        {Array.from({ length: PIN_LENGTH }, (_, index) => <div key={index} className="h-3.5 w-3.5 rounded-full" style={{ background: index < digits.length ? 'var(--accent)' : 'var(--border)' }} />)}
      </motion.div>
      <motion.div variants={childV} data-testid="onboarding-pin-pad" className="grid grid-cols-3 gap-2.5">
        {PIN_KEYS.map((key, index) => <button key={index} type="button" onClick={() => key && onKey(key)} disabled={!key} className="focus-ring h-13 rounded-xl border text-xl font-semibold disabled:opacity-0" style={{ background: key ? 'var(--surface2)' : 'transparent', borderColor: key ? 'var(--border)' : 'transparent', color: key === '⌫' ? 'var(--text2)' : 'var(--text)' }}>{key}</button>)}
      </motion.div>
    </div>
  );
}

function Biometric({ bioError }: { bioError: string | null }) {
  return (
    <div className="pt-[clamp(0.75rem,2.5dvh,1.25rem)]">
      <IconBadge><Fingerprint size={24} weight="duotone" aria-hidden="true" /></IconBadge>
      <Eyebrow>Extra slot</Eyebrow>
      <Title compact>Liever met één blik naar binnen?</Title>
      <motion.p variants={childV} className="mt-[clamp(1.5rem,3.5dvh,1.75rem)] text-base leading-7" style={{ color: 'var(--text2)' }}>Gebruik Face ID of je vingerafdruk.<br />Je PIN blijft altijd achter de hand.</motion.p>
      {bioError && <motion.p variants={childV} className="mt-6 whitespace-pre-line text-base leading-7" style={{ color: 'var(--hard-no)' }}>{bioError}</motion.p>}
    </div>
  );
}

function Finale({ onComplete }: { onComplete: () => void }) {
  return (
    <div className="pt-[clamp(1rem,3.5dvh,2.5rem)]">
      <IconBadge bordered><Lock size={24} weight="duotone" aria-hidden="true" /></IconBadge>
      <motion.h2 variants={childV} className="serif-safe mt-[clamp(1.25rem,3dvh,1.75rem)] text-[clamp(2.2rem,9.5vw,2.5rem)] leading-[1.05]" style={{ fontFamily: "var(--font-display, Georgia, serif)", fontWeight: 500 }}>Genoeg voorspel.</motion.h2>
      <motion.p variants={childV} className="mt-[clamp(1rem,2.4dvh,1.25rem)] text-xl font-medium leading-8">Nu is de beurt aan jou.</motion.p>
      <motion.div variants={childV} className="mt-[clamp(1.5rem,4dvh,2rem)]">
        <TurnDial onComplete={onComplete} />
      </motion.div>
    </div>
  );
}
