/** Motion tokens theo chuẩn uiarc (spring không giật, hardware-accelerated). */
export const motionTokens = {
  duration: { instant: 0.12, fast: 0.16, exit: 0.18, standard: 0.24, considered: 0.42 },
  ease: {
    enter: [0.16, 1, 0.3, 1] as const,
    exit: [0.7, 0, 0.84, 0] as const,
    standard: [0.22, 1, 0.36, 1] as const,
  },
  spring: {
    responsive: { type: 'spring' as const, stiffness: 520, damping: 44 },
    gentle: { type: 'spring' as const, stiffness: 340, damping: 34 },
    snappy: { type: 'spring' as const, visualDuration: 0.26, bounce: 0 },
    smooth: { type: 'spring' as const, visualDuration: 0.4, bounce: 0 },
    morph: { type: 'spring' as const, visualDuration: 0.42, bounce: 0 },
  },
  stagger: { item: 0.04, line: 0.08 },
} as const;

export const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: motionTokens.spring.smooth,
  },
};

export const staggerList = {
  hidden: {},
  visible: {
    transition: { staggerChildren: motionTokens.stagger.item },
  },
};