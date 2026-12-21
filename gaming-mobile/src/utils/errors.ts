/** Why saving failed: the server's own words, or that the phone couldn't reach it. */
export const saveProblem = (error: any): string =>
  error?.response?.data?.message ?? "Couldn't save. Check your internet connection and try again.";
