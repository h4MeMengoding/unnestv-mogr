// Temporal supersampling: a frame in motion is the average of several instants inside the shutter,
// like a real camera. This is what makes 25–60 fps motion read as smooth instead of stepped.

/** Sub-frame samples per blurred frame. */
export const SAMPLES = 8;
/** Shutter open time as a fraction of a frame (0.5 = 180°). */
export const SHUTTER = 0.5;
/** Every design finishes its entrance within this many seconds of the start, and starts its exit within this many of the end. */
export const MOTION_WINDOW = 1.4;

/** Times to draw and average for frame n. Trailing shutter, so frame 0 samples only t = 0. */
export function sampleTimes(n: number, fps: number, duration: number): number[] {
  const t = n / fps;
  if (t > MOTION_WINDOW && t < duration - MOTION_WINDOW) return [t];
  const open = SHUTTER / fps;
  return Array.from({ length: SAMPLES }, (_, i) => Math.max(0, t - open * (1 - (i + 1) / SAMPLES)));
}
