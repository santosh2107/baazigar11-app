// The same name rule as the server: spaces are tidied, then 2 to 50 characters without control characters.
export const NAME_MIN = 2;
export const NAME_MAX = 50;

export type NameCheck = { name: string; error?: undefined } | { name?: undefined; error: string };

export function checkName(raw: string): NameCheck {
  const name = raw.replace(/\s+/g, ' ').trim();
  if (!name) return { error: 'Enter your name.' };
  if (name.length < NAME_MIN || name.length > NAME_MAX)
    return { error: `Your name must have ${NAME_MIN} to ${NAME_MAX} characters.` };
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f-\u009f]/.test(name)) return { error: "Your name has a character that can't be used." };
  return { name };
}
