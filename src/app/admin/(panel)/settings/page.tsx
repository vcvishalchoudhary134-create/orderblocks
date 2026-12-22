import { saveSettings, saveTelegram } from "@/app/actions";
import ActionForm from "@/components/ActionForm";
import { Block, Head } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { banner, getSettings } from "@/lib/settings";
import { seenChats, telegramReady } from "@/lib/telegram";

export const dynamic = "force-dynamic";

export default async function Page() {
  await requireAdmin();
  const [settings, chats] = await Promise.all([getSettings(), seenChats()]);
  return (
    <>
      <Head title="Settings" text="Prices, the promotion banner and Telegram. Changes are written to the activity log." />
    <Block title="Settings">
      <ActionForm action={saveSettings} button="Save settings" className="max-w-sm text-sm">
        <label>UPI ID for payments<input name="upi" defaultValue={settings.upi} placeholder="name@bank" className="field" /></label>
        <p className="mt-1 text-muted">Leave empty to keep checkout closed.</p>
        <label className="mt-3 block">Monthly price in rupees<input name="monthly" type="number" min="1" defaultValue={settings.monthly} className="field" /></label>
        <label className="mt-3 block">Yearly price in rupees<input name="yearly" type="number" min="1" defaultValue={settings.yearly} className="field" /></label>
        <label className="mt-3 block">Starter (30 days, small entry plan) in rupees<input name="trial" type="number" min="1" defaultValue={settings.trial} className="field" /></label>
        <label className="mt-3 block">Pro + Telegram monthly in rupees<input name="plus" type="number" min="1" defaultValue={settings.plus} className="field" /></label>
        <label className="mt-3 block">Pro + Telegram yearly in rupees<input name="plusYearly" type="number" min="1" defaultValue={settings.plusYearly} className="field" /></label>
        <label className="mt-5 block">Promotion banner text<input name="bannerText" maxLength={160} defaultValue={settings.bannerText} placeholder={banner({ ...settings, bannerText: "" })?.text ?? ""} className="field" /></label>
        <p className="mt-1 text-muted">Leave empty for the automatic message shown above. Type off to hide the banner.</p>
        <label className="mt-3 block">Banner link<input name="bannerLink" defaultValue={settings.bannerLink} placeholder="/register" className="field" /></label>
        <p className="mt-4 text-muted">The app is paid only: new accounts choose a plan at the end of the welcome questions and pay before it opens.</p>
      </ActionForm>
    </Block>

    <Block title="Telegram">
      {telegramReady() ? (
        <ActionForm action={saveTelegram} button="Save and send a test message" className="max-w-sm text-sm">
          <input type="hidden" name="test" value="1" />
          <p className="text-muted">
            Add the bot to both chats as an admin (with permission to invite and remove members). Each chat then appears below.
            The paid chat gets every live alert; the free chat gets a summary after the open and after the close.
          </p>
          {(["tgFree", "tgPaid"] as const).map((key) => (
            <label key={key} className="mt-3 block">
              {key === "tgFree" ? "Free chat" : "Paid chat"}
              <select name={key} defaultValue={settings[key]} className="field">
                <option value="">None</option>
                {chats.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </label>
          ))}
        </ActionForm>
      ) : (
        <p className="max-w-xl text-sm text-muted">
          Create a bot with @BotFather on Telegram, put its token in .env as TELEGRAM_BOT_TOKEN, set SITE_URL to this site&apos;s address,
          and restart the server. Then add the bot to your free and paid chats as an admin.
        </p>
      )}
    </Block>
    </>
  );
}
