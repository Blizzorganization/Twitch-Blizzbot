import { PermissionFlagsBits } from "discord.js";
import { config } from "../config.js";

export const P = config.bot.prefix;
export const cn = (s) => s.replace(/^!/, "").toLowerCase();

/** Darf der Nutzer die Verwaltungs-Commands nutzen? s = Discord-Einstellungen des Kanals (Admin-Rolle oder "Server verwalten"). */
export function isAllowed(interaction, s) {
    const roleId = s?.adminRoleId;
    if (roleId && interaction.member?.roles?.cache?.has(roleId)) return true;
    return interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild) ?? false;
}

/**
 * Ist der Verwaltungs-Kanal eingestellt, funktionieren die Verwaltungs-Commands (und das Menü /verwaltung) nur dort.
 * Gibt die Hinweistext zurück, wenn der Befehl im falschen Kanal benutzt wird, sonst null.
 */
export function wrongAdminChannel(interaction, settings) {
    if (!settings.adminChannelId || interaction.channelId === settings.adminChannelId) return null;
    return `⛔ Die Verwaltungs-Befehle funktionieren nur im Kanal <#${settings.adminChannelId}>.`;
}
