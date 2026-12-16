import net from "node:net";
import tls from "node:tls";

// TEMPORARY, for /mail-test only: sends one plain email with the SMTP_* settings and says at which step it failed.
// The error text never contains the host, the user name or the password.
export async function sendBySmtp(to: string, subject: string, body: string): Promise<{ ok: boolean; text: string }> {
  const { SMTP_HOST: host = "", SMTP_PORT = "587", SMTP_USER: user = "", SMTP_PASS: pass = "", MAIL_FROM = "" } = process.env;
  const missing = Object.entries({ SMTP_HOST: host, SMTP_USER: user, SMTP_PASS: pass, MAIL_FROM }).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) return { ok: false, text: `Missing: ${missing.join(", ")}` };
  const from = /<([^<>\s]+@[^<>\s]+)>/.exec(MAIL_FROM)?.[1] ?? MAIL_FROM.trim();
  const port = Number(SMTP_PORT);
  const hide = (s: string) => [pass, user, host, Buffer.from(pass).toString("base64"), Buffer.from(user).toString("base64")].reduce((t, v) => t.replaceAll(v, "***"), s).slice(0, 250);

  let step = "connecting to the mail server";
  let socket: net.Socket | undefined;
  try {
    socket = port === 465 ? tls.connect({ host, port, servername: host }) : net.connect({ host, port });
    let line = reader(socket);
    // Sends a command and waits for the answer, which must start with the expected digit.
    const say = async (command: string | null, expect: string) => {
      if (command !== null) socket!.write(`${command}\r\n`);
      const reply = await line();
      if (!reply.startsWith(expect)) throw new Error(reply);
    };
    await say(null, "2");
    await say("EHLO orderblocks.in", "2");
    if (port !== 465) {
      step = "starting encryption";
      await say("STARTTLS", "2");
      socket.removeAllListeners();
      socket = tls.connect({ socket, servername: host });
      line = reader(socket);
      await say("EHLO orderblocks.in", "2");
    }
    step = "signing in (SMTP_USER or SMTP_PASS)";
    await say("AUTH LOGIN", "3");
    await say(Buffer.from(user).toString("base64"), "3");
    await say(Buffer.from(pass).toString("base64"), "2");
    step = "setting the sender (MAIL_FROM)";
    await say(`MAIL FROM:<${from}>`, "2");
    step = "setting the recipient";
    await say(`RCPT TO:<${to}>`, "2");
    step = "sending the message";
    await say("DATA", "3");
    const headers = [`From: OrderBlocks <${from}>`, `To: <${to}>`, `Subject: ${subject}`, `Date: ${new Date().toUTCString()}`, `Message-ID: <${crypto.randomUUID()}@${from.split("@")[1]}>`, "MIME-Version: 1.0", "Content-Type: text/plain; charset=utf-8"];
    await say(`${headers.join("\r\n")}\r\n\r\n${body.replace(/\r?\n/g, "\r\n").replace(/^\./gm, "..")}\r\n.`, "2");
    socket.write("QUIT\r\n");
    return { ok: true, text: "The mail server accepted the email. Check the inbox and spam." };
  } catch (e) {
    return { ok: false, text: `Failed while ${step}: ${hide(e instanceof Error ? e.message : String(e))}` };
  } finally {
    socket?.end();
  }
}

// Reads one complete server answer at a time ("250-..." lines continue, "250 ..." ends).
function reader(socket: net.Socket) {
  let buffer = "";
  let wake: (() => void) | undefined;
  let failed: Error | undefined;
  const fail = (e: Error) => {
    failed ??= e;
    wake?.();
  };
  socket.setTimeout(15_000, () => fail(new Error("no answer for 15 seconds")));
  socket.on("data", (d) => {
    buffer += d.toString("utf8");
    wake?.();
  });
  socket.on("error", fail);
  socket.on("close", () => fail(new Error("the server closed the connection")));
  return async () => {
    for (;;) {
      const m = /^(?:\d{3}-[^\n]*\n)*\d{3}(?: [^\n]*)?\r?\n/.exec(buffer);
      if (m) {
        buffer = buffer.slice(m[0].length);
        return m[0].trim();
      }
      if (failed) throw failed;
      await new Promise<void>((resolve) => (wake = resolve));
    }
  };
}
