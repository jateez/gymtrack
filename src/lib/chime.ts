let audio: AudioContext | null = null

/** Phones only allow sound that starts from a tap, so this runs when a set is ticked. */
export function prepareChime(): void {
  audio ??= new AudioContext()
  if (audio.state !== 'running') void audio.resume().catch(() => {})
}

export function playChime(): void {
  navigator.vibrate?.([200, 100, 200])
  if (audio?.state !== 'running') return
  for (const delay of [0, 0.25]) beep(audio, audio.currentTime + delay)
}

function beep(context: AudioContext, start: number): void {
  const tone = context.createOscillator()
  const volume = context.createGain()
  tone.frequency.value = 880
  volume.gain.setValueAtTime(0.3, start)
  volume.gain.exponentialRampToValueAtTime(0.001, start + 0.2)
  tone.connect(volume).connect(context.destination)
  tone.start(start)
  tone.stop(start + 0.2)
}
