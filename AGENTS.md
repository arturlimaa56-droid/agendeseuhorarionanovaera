<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Barber-area logins live in Lovable Cloud (bcrypt-hashed via DB functions callable only by service_role) and are reached from public/nova-era.html through /api/public/barber-accounts; why: changes must apply on every device.
- The site editor queues photo writes only for the signed-in barber, while the administrator can save both profiles; why: unrelated unsynchronized photos must not cause authorized saves to fail.
- Reviews use an anonymous client with explicit read/insert policies; deletion validates a live barber session before using the privileged client, so visitors cannot erase reviews.
- The opening banner derives intervals from the booking slot generator, weekly closure and shared closed dates in the shop's time zone, so it stays aligned with existing availability.
- Keep the static page's feature rules inside its existing app-code closure, so the current HTML export and editor retain the added features.
