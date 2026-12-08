/** The "Try as" menu: on when NEXT_PUBLIC_DEMO_LOGIN=on (read when the site is built). */
export const demoLoginOn = process.env.NEXT_PUBLIC_DEMO_LOGIN === "on";

/** Demo person → the test account it signs in to. Only these accounts can be reached without a password. */
export const DEMO_ACCOUNTS: Readonly<Record<string, string>> = {
  "u-meera": "meera@civicintent.test",
  "u-ravi-s": "ravi-s@civicintent.test",
  "u-ravi-l": "ravi-l@civicintent.test",
  "u-officer": "officer@civicintent.test",
  "u-admin": "admin@civicintent.test",
};
