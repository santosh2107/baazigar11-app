// DRAFT terms and privacy text, written from the MVP document. Replace it with the client's reviewed text before
// launch: the document lists "Terms, privacy policy and legal check" as a client item.

export type LegalPage = 'terms' | 'privacy';

export interface LegalSection {
  heading: string;
  body: string;
}

export const LEGAL: Record<LegalPage, { title: string; sections: LegalSection[] }> = {
  terms: {
    title: 'Terms of Use',
    sections: [
      {
        heading: 'Free to play',
        body: 'Baazigar11 is free. There is no entry fee, no deposit and no prize money. Points are virtual, for fun only, and can never be exchanged for money, goods or rewards.',
      },
      { heading: 'Who can play', body: 'You must be 18 or older to use the app.' },
      {
        heading: 'Fair play',
        body: 'Use one account, your own mobile number and a name that is not offensive. We may block accounts that cheat, misuse the app or break these terms.',
      },
      {
        heading: 'Points and results',
        body: 'Points come from match data and may be corrected after a match. Final points are the ones shown once a match is marked final.',
      },
      {
        heading: 'Changes',
        body: 'We may change the app or these terms. If you keep using the app after a change, you accept the new terms.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    sections: [
      {
        heading: 'What we keep',
        body: 'Your name, mobile number and, if you give it, your email address. We also keep the teams you make and the predictions you answer.',
      },
      {
        heading: 'Why',
        body: 'To log you in, run the games, show leaderboards and answer your support messages. Other players only see your name and points.',
      },
      {
        heading: 'Sharing',
        body: 'We do not sell your data. We use service providers, such as for text messages and hosting, only to run the app.',
      },
      {
        heading: 'Deleting your account',
        body: 'Go to Profile and tap Delete account. Your name, number and email are removed at once. Your past teams stay on leaderboards as "Deleted player", so other players\' ranks do not change.',
      },
      { heading: 'Contact', body: 'Questions about your data? Reach us from Help & Support.' },
    ],
  },
};
