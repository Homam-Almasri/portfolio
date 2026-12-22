/** Stops a line from breaking after a hyphen, so "Al-Dawamneh" and "(AI-Guided)" stay whole. */
export const whole = (text: string) => text.replace(/-(?=\w)/g, "-\u2060");
