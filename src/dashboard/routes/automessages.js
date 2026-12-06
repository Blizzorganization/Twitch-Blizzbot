/** Dashboard-Routen: Automessages */
import { logAudit } from "../../db/audit.js";
import { automessageCommandName } from "../../db/automessages.js";
import { resolveCommand } from "../../db/commands.js";
import { listAutomessages, addAutomessage, updateAutomessage, deleteAutomessage, setAutomessageEnabled, isAutomessageEnabled } from "../../db/automessages.js";
import { getChannelSettings } from "../../db/channel-settings.js";
import { wrap, channelOf, channelAccessMiddleware } from "../context.js";

export function registerAutomessages(api) {
    /* Automessages */
    api.get("/automessages", channelAccessMiddleware, wrap(async (req, res) => {
        const channel = channelOf(req);
        res.json({
            enabled: await isAutomessageEnabled(channel),
            delayMinutes: (await getChannelSettings(channel)).automessageDelay,
            // missing: beginnt mit einem Command, den es nicht (mehr) gibt oder der ausgeschaltet ist -> der Bot sendet sie nicht
            messages: await Promise.all((await listAutomessages(channel)).map(async (m) => {
                const name = automessageCommandName(m.message);
                if (!name) return m;
                const cmd = await resolveCommand(channel, name);
                return { ...m, missing: !cmd ? "not_found" : cmd.enabled === false ? "disabled" : undefined };
            })),
        });
    }));
    api.post("/automessages", channelAccessMiddleware, wrap(async (req, res) => {
        const message = String(req.body.message ?? "").trim();
        if (!message) return res.status(400).json({ error: "message ist Pflicht" });
        const delayMinutes = req.body.delayMinutes !== undefined ? Number(req.body.delayMinutes) || null : null;
        res.status(201).json({ ok: true, id: await addAutomessage(channelOf(req), message, delayMinutes) });
    }));
    api.put("/automessages/enabled", channelAccessMiddleware, wrap(async (req, res) => {
        const channel = channelOf(req);
        const was = await isAutomessageEnabled(channel);
        await setAutomessageEnabled(channel, !!req.body.enabled);
        if (was !== !!req.body.enabled) logAudit({ actor: req.user.username, action: req.body.enabled ? "enable" : "disable", targetType: "module", target: "Automessages", channel, details: { setting: "automessage" } });
        res.json({ ok: true });
    }));
    api.put("/automessages/:id", channelAccessMiddleware, wrap(async (req, res) => {
        const body = {};
        if (req.body.message !== undefined) body.message = String(req.body.message).trim();
        if (req.body.delayMinutes !== undefined) body.delayMinutes = Number(req.body.delayMinutes) || null;
        if (req.body.standalone !== undefined) body.standalone = !!req.body.standalone;
        const ok = await updateAutomessage(channelOf(req), Number(req.params.id), body);
        res.status(ok ? 200 : 404).json({ ok });
    }));
    api.delete("/automessages/:id", channelAccessMiddleware, wrap(async (req, res) => {
        const ok = await deleteAutomessage(channelOf(req), Number(req.params.id));
        res.status(ok ? 200 : 404).json({ ok });
    }));
}
