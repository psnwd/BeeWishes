let printed = false;

const BANNER = `████ █████ █████ █   █ ███ ████ █  █ █████ ████
█  █ █     █     █   █  █  █    █  █ █     █
███  ████  ████  █ █ █  █  ███  ████ ████  ███
█  █ █     █     █ █ █  █     █ █  █ █        █
████ █████ █████  █ █  ███ ████ █  █ █████ ████`;

/** One-time, friendly developer console note. */
export function printConsoleBanner() {
  if (printed || typeof window === "undefined") return;
  printed = true;
  try {
    console.log(
      `%c${BANNER}\n%cA tree your friends fill with gifts.\n%cMade with care by BlackCAT · https://beewishes.app\nFound a bug or just want to say hi? contact@beewishes.app`,
      "color:#E5B567; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.15;",
      "color:#7BD6A4; font-size: 13px; font-weight: 700; line-height: 1.6;",
      "color:#9aa0a6; font-size: 12px; line-height: 1.6;",
    );
  } catch {
    /* console can be unavailable or overridden */
  }
}
