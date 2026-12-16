// TEMPORARY: /mail-test closes by itself, in case it is not deleted in time.
export const open = () => Date.now() < Date.parse("2026-12-18T23:59:00+05:30");
