'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Fingerprint,
  HeartBreak,
  Lock,
  Heart,
  StarFour,
  Key,
  ShieldCheck,
} from '@phosphor-icons/react';
import { useStore } from '@/lib/store';
import Wordmark from '@/components/Wordmark';
import WelcomeCarousel, { Layer } from './WelcomeCarousel';
import styles from './WelcomeCarousel.module.css';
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

export default function Onboarding({ onComplete, onRestore }: OnboardingProps) {
  const t = useMotionSafe();
  const [step, setStep] = useState(0);
  const [lockout, setLockout] = useState(false);
  const [restoreRequested, setRestoreRequested] = useState(false);
  const [lockSub, setLockSub] = useState<LockSub>('intro');
  const [pin1, setPin1] = useState<string[]>([]);
  const [pin2, setPin2] = useState<string[]>([]);
  const [pinMismatch, setPinMismatch] = useState(false);
  const [bioAvailable, setBioAvailable] = useState(false);
  const [bioLoading, setBioLoading] = useState(false);
  const [bioError, setBioError] = useState<string | null>(null);

  const setAppLockPin = useStore((s) => s.setAppLockPin);
  const enableBiometric = useStore((s) => s.enableBiometric);

  useEffect(() => {
    isPlatformAuthenticatorAvailable().then(setBioAvailable);
  }, []);

  // An outgoing button can still receive a second tap during its exit.
  const advance = () => setStep(step + 1);

  async function handlePinKey(key: string) {
    const active = lockSub === 'pin1' ? pin1 : pin2;
    const setActive = lockSub === 'pin1' ? setPin1 : setPin2;

    if (key === '⌫') {
      setActive((digits) => digits.slice(0, -1));
      return;
    }
    if (active.length >= PIN_LENGTH) return;

    setPinMismatch(false);
    const next = [...active, key];
    setActive(next);
    if (next.length < PIN_LENGTH) return;

    if (lockSub === 'pin1') {
      setLockSub('pin2');
      return;
    }

    if (next.join('') !== pin1.join('')) {
      setPinMismatch(true);
      setPin1([]);
      setPin2([]);
      setLockSub('pin1');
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
  const enteringPin = step === 2 && (lockSub === 'pin1' || lockSub === 'pin2');

  return (
    <div
      className={`fixed inset-x-0 top-0 z-[500] isolate overflow-hidden ${styles.setup}`}
      style={{ '--page': step - 1, '--tint': step === 2 ? 'var(--accent2)' : 'var(--accent)' } as React.CSSProperties}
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
        <div className={styles.column}>
          <div className={styles.wash} />
          <header className="flex min-h-11 items-center justify-between px-[var(--page-gutter)]">
            <Wordmark className="text-3xl" />
            {restoreRequested ? <span className="text-sm">Back-up herstellen</span> : (
              <div className="flex gap-2" role="img" aria-label={`Stap ${step} van ${SETUP_STEPS}`}>
                {Array.from({ length: SETUP_STEPS }, (_, index) => (
                  <span key={index} className={styles.dot} style={{ '--i': index } as React.CSSProperties} />
                ))}
              </div>
            )}
          </header>

          <div className="min-h-0 overflow-y-auto overscroll-contain" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step}
                initial={{ opacity: 0, y: t.reduced ? 0 : 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: t.reduced ? 0 : -8 }}
                transition={t.enter}
                className="flex min-h-full flex-col"
              >
                <motion.div variants={STAGGER_CHILDREN} initial="hidden" animate="show" className={enteringPin ? "pt-[clamp(0px,50dvh-18rem,9rem)] text-center" : "grid flex-1 grid-rows-[1fr_auto] text-center"}>
                  {step === 1 && <AgeGate />}
                  {step === 2 && lockSub === 'intro' && <Privacy bioAvailable={bioAvailable} />}
                  {step === 2 && lockSub === 'biometric' && <Biometric bioError={bioError} />}
                  {step === 2 && (lockSub === 'pin1' || lockSub === 'pin2') && (
                    <Pin sub={lockSub} digits={currentDigits} pinMismatch={pinMismatch} onKey={handlePinKey} />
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
                className="px-[var(--page-gutter)]"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={enteringPin ? 'pin' : barKey}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={t.fast}
                    className="flex flex-col items-center gap-1"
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
                      <Action onClick={() => { setPin1([]); setPin2([]); setPinMismatch(false); setLockSub('intro'); }}>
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
        </div>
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
      className={`focus-ring flex min-h-11 items-center justify-center gap-2 px-5 disabled:opacity-50 ${primary ? styles.primary : 'text-sm font-semibold'}`}
    >
      {children}
    </motion.button>
  );
}

function SetupSlide({ icon, seal, title, children }: {
  icon: React.ReactNode;
  seal: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <div className={styles.stage} aria-hidden="true">
        <div className={styles.slide} data-testid="setup-art">
          <Layer speed={0.55} className={styles.orbit}><StarFour weight="fill" size="1.3em" /></Layer>
          <Layer speed={0.8} tilt={-7} className={styles.dial}>{icon}</Layer>
          <Layer speed={1.45} tilt={9} className={styles.seal}>{seal}</Layer>
        </div>
      </div>
      <motion.div variants={childV} className={styles.copy}>
        <h2 className="serif-safe">{title}</h2>
        {children}
      </motion.div>
    </>
  );
}

function AgeGate() {
  return (
    <SetupSlide title="18+?" icon={<Heart size="6em" weight="duotone" />} seal={<ShieldCheck size="1.6em" weight="fill" />}>
      <p>KinkSync gaat over seks, BDSM, verlangens en grenzen.</p>
      <p>Een match is nooit automatisch toestemming. Bespreek samen wat je allebei wilt.</p>
      <p className="font-semibold">Je moet wel 18 of ouder zijn.</p>
    </SetupSlide>
  );
}

function Privacy({ bioAvailable }: { bioAvailable: boolean }) {
  return (
    <SetupSlide title="Een PIN erop?" icon={<Lock size="6em" weight="duotone" />} seal={<Key size="1.5em" weight="fill" />}>
      <p>Vergrendel KinkSync met vier cijfers.
        {bioAvailable && ' Daarna kun je ook je gezicht of vingerafdruk gebruiken.'}
      </p>
      <p>Dat kan ook later via Instellingen.</p>
    </SetupSlide>
  );
}

function Pin({ sub, digits, pinMismatch, onKey }: { sub: 'pin1' | 'pin2'; digits: string[]; pinMismatch: boolean; onKey: (key: string) => void }) {
  const t = useMotionSafe();

  return (
    <div className="mx-auto w-full max-w-[21rem] px-4 py-2">
      <h2 className="serif-safe grid text-[clamp(1.65rem,7.6vw,2rem)] leading-[1.12] text-balance">
        <span className={`col-start-1 row-start-1 ${sub === 'pin1' ? '' : 'invisible'}`}>Hou nieuwsgierige vingers buiten.</span>
        {sub === 'pin2' && <span className="col-start-1 row-start-1">Nog één keer.</span>}
      </h2>
      <motion.p
        variants={childV}
        data-testid="onboarding-pin-copy"
        className="mt-2 flex min-h-14 items-start justify-center px-1 text-base leading-7"
        style={{ color: 'var(--text2)' }}
      >
        {pinMismatch ? <>De codes verschillen.<br />Kies opnieuw vier cijfers.</>
          : sub === 'pin1' ? <>Vier cijfers.<br />Hou ze voor jezelf.</> : 'Dezelfde vier cijfers.'}
      </motion.p>
      <motion.div variants={childV} animate={pinMismatch && !t.reduced ? { x: [0, -8, 8, -6, 6, 0] } : undefined} transition={pinMismatch && !t.reduced ? SHAKE_ANIM : t.fast} className="my-[clamp(.75rem,2.2dvh,1.5rem)] flex justify-center gap-4">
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
    <SetupSlide title="Liever met één blik naar binnen?" icon={<Fingerprint size="6em" weight="duotone" />} seal={<Lock size="1.5em" weight="fill" />}>
      <p>Gebruik Face ID of je vingerafdruk. Je PIN blijft altijd achter de hand.</p>
      {bioError && <p role="alert" style={{ color: 'var(--hard-no)' }}>{bioError}</p>}
    </SetupSlide>
  );
}

function Finale({ onComplete }: { onComplete: () => void }) {
  return (
    <>
      <div className={styles.vault}>
        <div className={styles.stage} aria-hidden="true">
          <div className={styles.slide}>
            <Layer speed={0.55} className={styles.orbit}><StarFour weight="fill" size="1.3em" /></Layer>
          </div>
        </div>
        <TurnDial onComplete={onComplete} />
      </div>
      <motion.div variants={childV} className={styles.copy}>
        <h2 className="serif-safe">Genoeg voorspel.</h2>
        <p>Nu is de beurt aan jou.</p>
      </motion.div>
    </>
  );
}
