// A desktop notification, if the person allowed them. Android browsers have Notification but refuse
// `new Notification()` with an error, so a failure here must not reach the page.
export function desktopNotify(title: string, tag: string, body?: string, onClick?: () => void) {
  if (!("Notification" in window) || Notification.permission !== "granted") return false;
  try {
    const note = new Notification(title, { tag, body });
    note.onclick = () => {
      window.focus();
      onClick?.();
      note.close();
    };
    return true;
  } catch {
    return false;
  }
}
