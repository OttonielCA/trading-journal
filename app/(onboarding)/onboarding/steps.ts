export const TOTAL_STEPS = 7;

export interface StepMeta {
  kicker: string;
  title: string;
  blurb: string;
}

/**
 * Wizard copy. Steps are 1-indexed; the URL is `/onboarding/{step}`. Existing
 * users see the same sequence — the shell gate sends any account without a
 * completed profile here.
 */
export const STEP_META: Record<number, StepMeta> = {
  1: {
    kicker: "Welcome",
    title: "Set up your journal",
    blurb:
      "Two minutes of setup. chrt uses it to pre-fill your logs and tune your numbers. Everything here can be changed later.",
  },
  2: {
    kicker: "About you",
    title: "Your experience",
    blurb: "So the app can meet you where you are.",
  },
  3: {
    kicker: "Markets",
    title: "What you trade",
    blurb: "We'll surface these when you log a trade.",
  },
  4: {
    kicker: "Account",
    title: "Size and risk",
    blurb:
      "Used only inside your journal to contextualize risk. Your balance is never shared.",
  },
  5: {
    kicker: "Strategy",
    title: "How you trade",
    blurb: "These become the options you pick from on every trade.",
  },
  6: {
    kicker: "Goals",
    title: "What you're after",
    blurb: "Helps us shape the experience around what matters to you.",
  },
  7: {
    kicker: "Ready",
    title: "Review",
    blurb: "Confirm your setup, then start logging.",
  },
};
