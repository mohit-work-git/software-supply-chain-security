export const Ecosystem = {
  NPM: "NPM",
} as const;

export type Ecosystem = (typeof Ecosystem)[keyof typeof Ecosystem];
