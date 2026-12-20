/* A clock that runs at a speed chosen with buttons: years on levels 3 and 5, seconds of slow
   motion on the mergers. A looping clock starts again at the end. */

export class PlayClock {
  readonly min: number;
  readonly max: number;
  /** Where "now" or "start" puts it. */
  readonly now: number;
  readonly loop: boolean;
  speed: number;
  /** The speed before a pause, for the space bar. */
  speedBefore: number;
  private base: number;
  private since = performance.now();

  constructor(options: {
    min: number;
    max: number;
    now: number;
    start?: number;
    speed?: number;
    speedBefore?: number;
    loop?: boolean;
  }) {
    this.min = options.min;
    this.max = options.max;
    this.now = options.now;
    this.loop = options.loop ?? false;
    this.base = options.start ?? options.now;
    this.speed = options.speed ?? 0;
    this.speedBefore = options.speedBefore ?? 1;
  }

  value(): number {
    const v = this.base + ((performance.now() - this.since) / 1000) * this.speed;
    if (this.loop && v >= this.max) {
      this.set(this.min);
      return this.min;
    }
    return Math.min(this.max, Math.max(this.min, v));
  }

  set(v: number): void {
    this.base = Math.min(this.max, Math.max(this.min, v));
    this.since = performance.now();
  }

  setSpeed(speed: number): void {
    this.set(this.value());
    if (speed === 0 && this.speed !== 0) this.speedBefore = this.speed;
    this.speed = speed;
  }
}
