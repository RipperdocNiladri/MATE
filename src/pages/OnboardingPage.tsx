import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronRight, ShieldCheck, Youtube } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from '../components/BrandLogo';
import { SubjectIcon } from '../components/SubjectIcon';

const TOTAL_STEPS = 5;

export const OnboardingPage: React.FC = () => {
  const navigate = useNavigate();
  const { subjects, user, updateUser, connectYouTube } = useApp();
  const [step, setStep] = useState(1);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(['sub-ee', 'sub-python']);
  const [goalMin, setGoalMin] = useState<number>(user.dailyGoalMinutes);

  const toggleSubject = (id: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const finish = () => {
    updateUser({ dailyGoalMinutes: goalMin });
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <header className="h-16 px-6 border-b border-border flex items-center justify-between">
        <BrandLogo />
        <button
          type="button"
          onClick={finish}
          className="text-xs font-medium text-ink-muted hover:text-ink transition-colors"
        >
          Skip setup
        </button>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-5">
        <div className="w-full max-w-xl space-y-6">
          {/* Calm Step Indicator */}
          <div className="flex items-center gap-2" aria-label={`Step ${step} of ${TOTAL_STEPS}`}>
            {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
              <div
                key={idx}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  idx + 1 <= step ? 'bg-primary' : 'bg-surface-secondary'
                }`}
              />
            ))}
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-subtle space-y-6">
            {step === 1 && (
              <div className="text-center space-y-4">
                <img
                  src="/images/hero-desk.png"
                  alt="Quiet study desk"
                  className="w-48 h-36 mx-auto rounded-xl object-cover border border-border"
                />
                <div className="space-y-2">
                  <p className="text-xs font-medium text-primary">Step 1 of 5</p>
                  <h1 className="font-display font-bold text-2xl text-ink">Welcome to M.A.T.E., {user.name}.</h1>
                  <p className="text-sm text-ink-muted max-w-md mx-auto">
                    Your calm workspace for learning from YouTube lectures without comments, Shorts, or algorithmic feeds.
                  </p>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-primary">Step 2 of 5 · Optional</p>
                  <h1 className="font-display font-bold text-2xl text-ink mt-1">Connect your YouTube account</h1>
                  <p className="text-sm text-ink-muted mt-1">
                    Import your saved learning playlists in one click. You can also paste links manually anytime.
                  </p>
                </div>

                <div className="rounded-card border border-border bg-surface-warm p-4 space-y-2 text-xs text-ink-muted">
                  <div className="flex items-center gap-2 font-medium text-ink text-sm">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Read-only permissions explained
                  </div>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>View your YouTube playlists and course titles.</li>
                    <li>We never post comments, subscribe, delete, or modify your playlists.</li>
                    <li>Simulated locally in this prototype — no real OAuth tokens are stored.</li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    connectYouTube();
                    setStep(3);
                  }}
                  className="w-full h-11 rounded-btn bg-secondary text-secondary-foreground text-sm font-medium hover:bg-secondary-hover transition-colors inline-flex items-center justify-center gap-2"
                >
                  <Youtube className="h-4 w-4" />
                  {user.youtubeConnected ? 'YouTube Connected ✓' : 'Connect YouTube (Read-only)'}
                </button>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-primary">Step 3 of 5 · Optional</p>
                  <h1 className="font-display font-bold text-2xl text-ink mt-1">Choose your subjects</h1>
                  <p className="text-sm text-ink-muted mt-1">
                    We will organize your imported lectures into clean pastel collections.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {subjects.map((sub) => {
                    const selected = selectedSubjects.includes(sub.id);
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => toggleSubject(sub.id)}
                        className={`flex items-center gap-3 p-3.5 rounded-card border text-left transition-colors ${
                          selected
                            ? 'border-primary bg-pastel-sage-soft/50'
                            : 'border-border bg-canvas hover:bg-surface-secondary'
                        }`}
                      >
                        <SubjectIcon subject={sub} size="sm" />
                        <span className="flex-1 text-sm font-medium text-ink">{sub.name}</span>
                        <span
                          className={`h-5 w-5 rounded-full border inline-flex items-center justify-center ${
                            selected
                              ? 'bg-primary border-primary text-primary-foreground'
                              : 'border-border'
                          }`}
                        >
                          {selected && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-primary">Step 4 of 5 · Optional</p>
                  <h1 className="font-display font-bold text-2xl text-ink mt-1">Set a gentle daily goal</h1>
                  <p className="text-sm text-ink-muted mt-1">
                    No streaks or guilt messages—just a calm reference point for your week.
                  </p>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                  {[20, 30, 45, 60].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setGoalMin(m)}
                      className={`h-12 rounded-btn border text-sm font-medium font-mono tabular-nums transition-colors ${
                        goalMin === m
                          ? 'border-primary bg-pastel-sage-soft text-pastel-sage-ink'
                          : 'border-border bg-canvas text-ink-muted hover:text-ink'
                      }`}
                    >
                      {m} min
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="text-center space-y-4">
                <div className="h-14 w-14 mx-auto rounded-2xl bg-pastel-sage-soft text-pastel-sage-ink inline-flex items-center justify-center">
                  <Check className="h-7 w-7" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-primary">Step 5 of 5</p>
                  <h1 className="font-display font-bold text-2xl text-ink">Your study room is ready.</h1>
                  <p className="text-sm text-ink-muted max-w-sm mx-auto">
                    Daily goal set to {goalMin} min · {selectedSubjects.length} subjects selected. Everything can be adjusted in Settings anytime.
                  </p>
                </div>
              </div>
            )}

            {/* Footer Controls */}
            <div className="flex items-center justify-between pt-4 border-t border-border">
              <button
                type="button"
                onClick={() => (step === 1 ? navigate('/dashboard') : setStep(step - 1))}
                className="h-9 px-3 rounded-btn text-sm text-ink-muted hover:text-ink transition-colors"
              >
                {step === 1 ? 'Skip for now' : 'Back'}
              </button>

              <div className="flex items-center gap-2">
                {step >= 2 && step <= 4 && (
                  <button
                    type="button"
                    onClick={() => setStep(step + 1)}
                    className="h-9 px-3 rounded-btn text-sm text-ink-muted hover:text-ink"
                  >
                    Skip
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => (step === TOTAL_STEPS ? finish() : setStep(step + 1))}
                  className="inline-flex items-center gap-1.5 h-10 px-5 rounded-btn bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition-colors"
                >
                  {step === TOTAL_STEPS ? 'Open Dashboard' : 'Continue'}
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
