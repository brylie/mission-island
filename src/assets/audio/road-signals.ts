export const roadTones = {
  horn: { pitches: [294, 370], sweep: 5, duration: 0.32, gain: 0.31, harmonics: [1, 0.63, 0.41, 0.22, 0.12] },
  chirp: { pitches: [510], sweep: 300, duration: 0.21, gain: 0.22, harmonics: [1, 0.24, 0.12] },
  siren: { pitches: [480], sweep: 160, duration: 0.76, gain: 0.17, harmonics: [1, 0.36, 0.18, 0.08] },
} as const
export const sirenIntervalSeconds = 1.65
export const signalEnvelope = { attack: 0.015, release: 0.09, sirenStep: 0.36, glide: 0.035 }
