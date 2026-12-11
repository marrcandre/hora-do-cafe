export interface AudioAlarmResult {
  playing: boolean;
  blocked: boolean;
}

interface AudioContextConstructor {
  new (): AudioContext;
}

function resolveAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === "undefined") {
    return null;
  }
  const win = window as Window & {
    AudioContext?: AudioContextConstructor;
    webkitAudioContext?: AudioContextConstructor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

export class AudioService {
  private context: AudioContext | null = null;
  private carrier: OscillatorNode | null = null;
  private lfo: OscillatorNode | null = null;
  private mainGain: GainNode | null = null;
  private modGain: GainNode | null = null;
  private active = false;
  private testTimeout: ReturnType<typeof setTimeout> | null = null;
  private readonly createContext: () => AudioContext | null;

  constructor(factory?: () => AudioContext | null) {
    this.createContext =
      factory ??
      (() => {
        const Ctor = resolveAudioContextConstructor();
        return Ctor ? new Ctor() : null;
      });
  }

  isPlaying(): boolean {
    return this.active;
  }

  private ensureContext(): AudioContext | null {
    if (this.context) {
      return this.context;
    }
    try {
      this.context = this.createContext();
      return this.context;
    } catch {
      this.context = null;
      return null;
    }
  }

  async unlock(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) {
      return false;
    }
    try {
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      return ctx.state === "running";
    } catch {
      return false;
    }
  }

  async startAlarm(): Promise<AudioAlarmResult> {
    if (this.active) {
      return { playing: true, blocked: false };
    }

    const ctx = this.ensureContext();
    if (!ctx) {
      return { playing: false, blocked: true };
    }

    try {
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      if (ctx.state !== "running") {
        return { playing: false, blocked: true };
      }

      const carrier = ctx.createOscillator();
      const mainGain = ctx.createGain();
      const lfo = ctx.createOscillator();
      const modGain = ctx.createGain();

      carrier.frequency.value = 880;
      mainGain.gain.value = 0.1;
      lfo.type = "square";
      lfo.frequency.value = 1.5;
      modGain.gain.value = 0.1;

      lfo.connect(modGain);
      modGain.connect(mainGain.gain);
      carrier.connect(mainGain);
      mainGain.connect(ctx.destination);

      carrier.start();
      lfo.start();

      this.carrier = carrier;
      this.mainGain = mainGain;
      this.lfo = lfo;
      this.modGain = modGain;
      this.active = true;

      return { playing: true, blocked: false };
    } catch {
      this.stopAlarm();
      return { playing: false, blocked: true };
    }
  }

  stopAlarm(): void {
    if (this.testTimeout !== null) {
      clearTimeout(this.testTimeout);
      this.testTimeout = null;
    }

    for (const node of [this.carrier, this.lfo]) {
      try {
        node?.stop();
        node?.disconnect();
      } catch {
        // Ignore already stopped/disconnected nodes.
      }
    }

    for (const gain of [this.mainGain, this.modGain]) {
      try {
        gain?.disconnect();
      } catch {
        // Ignore already disconnected gain nodes.
      }
    }

    this.carrier = null;
    this.lfo = null;
    this.mainGain = null;
    this.modGain = null;
    this.active = false;
  }

  async playTestTone(durationMs = 800): Promise<boolean> {
    const wasActive = this.active;
    if (wasActive) {
      return true;
    }
    const result = await this.startAlarm();
    if (!result.playing) {
      return false;
    }
    this.testTimeout = setTimeout(() => {
      this.stopAlarm();
    }, durationMs);
    return true;
  }
}
