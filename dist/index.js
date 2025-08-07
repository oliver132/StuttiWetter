"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const cron = __importStar(require("node-cron"));
const dotenv_1 = __importDefault(require("dotenv"));
const weatherService_1 = require("./weatherService");
dotenv_1.default.config();
class StuttgartWeatherBot {
    constructor() {
        this.targetChannelId = null;
        this.targetUserName = 'Blair';
        this.targetUserId = null;
        this.client = new discord_js_1.Client({
            intents: [
                discord_js_1.GatewayIntentBits.Guilds,
                discord_js_1.GatewayIntentBits.GuildMessages,
                discord_js_1.GatewayIntentBits.MessageContent
            ]
        });
        const openWeatherApiKey = process.env.OPENWEATHER_API_KEY;
        if (!openWeatherApiKey) {
            throw new Error('OPENWEATHER_API_KEY environment variable is required');
        }
        this.weatherService = new weatherService_1.WeatherService(openWeatherApiKey);
        this.setupEventHandlers();
        this.setupScheduledTasks();
    }
    setupEventHandlers() {
        this.client.once('ready', () => {
            console.log(`${this.client.user?.tag} has connected to Discord!`);
            console.log(`Bot is in ${this.client.guilds.cache.size} guilds`);
            // Set bot activity
            this.client.user?.setActivity('Stuttgart weather | !stutti', { type: 3 });
        });
        this.client.on('messageCreate', async (message) => {
            if (message.author.bot)
                return;
            const prefix = '!';
            if (!message.content.startsWith(prefix))
                return;
            const args = message.content.slice(prefix.length).trim().split(/ +/);
            const command = args.shift()?.toLowerCase();
            try {
                switch (command) {
                    case 'stutti':
                        await this.handleStuttiCommand(message);
                        break;
                    case 'set_channel':
                        await this.handleSetChannelCommand(message);
                        break;
                    case 'remove_schedule':
                        await this.handleRemoveScheduleCommand(message);
                        break;
                    case 'test_schedule':
                        await this.handleTestScheduleCommand(message);
                        break;
                    case 'mention_user':
                        await this.handleMentionUserCommand(message, args);
                        break;
                    case 'get_user_info':
                        await this.handleGetUserInfoCommand(message);
                        break;
                    case 'help_stuttgart':
                        await this.handleHelpCommand(message);
                        break;
                }
            }
            catch (error) {
                console.error('Command error:', error);
                await message.reply('❌ Ein Fehler ist aufgetreten. Bitte versuche es später erneut.');
            }
        });
    }
    async handleStuttiCommand(message) {
        console.log(`Stuttgart weather command requested by ${message.author.tag} in ${message.guild?.name}`);
        await message.channel.sendTyping();
        const forecastData = await this.weatherService.get7DayForecast();
        if (!forecastData) {
            await message.reply('❌ Fehler beim Abrufen der Wetterdaten. Bitte versuche es später erneut.');
            return;
        }
        const weatherTable = this.weatherService.formatWeatherTable(forecastData);
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle('🌤️ Stuttgart Wettervorhersage - 7 Tage')
            .setDescription(weatherTable)
            .setColor(0x3498db)
            .setFooter({ text: 'Daten von OpenWeatherMap' });
        await message.reply({ embeds: [embed] });
    }
    async handleSetChannelCommand(message) {
        if (!this.hasAdminPermission(message)) {
            await message.reply('❌ Du benötigst Administrator-Berechtigungen für diesen Befehl.');
            return;
        }
        this.targetChannelId = message.channel.id;
        console.log(`Target channel set to ${message.channel.name} (${message.channel.id})`);
        await message.reply('✅ Automatische Wetterupdates werden ab sofort jeden Sonntag um 21:00 Uhr in diesem Kanal gesendet!');
    }
    async handleRemoveScheduleCommand(message) {
        if (!this.hasAdminPermission(message)) {
            await message.reply('❌ Du benötigst Administrator-Berechtigungen für diesen Befehl.');
            return;
        }
        this.targetChannelId = null;
        console.log('Automatic weather updates disabled');
        await message.reply('❌ Automatische Wetterupdates wurden deaktiviert.');
    }
    async handleTestScheduleCommand(message) {
        if (!this.hasAdminPermission(message)) {
            await message.reply('❌ Du benötigst Administrator-Berechtigungen für diesen Befehl.');
            return;
        }
        if (!this.targetChannelId) {
            await message.reply('❌ Kein Kanal für automatische Updates konfiguriert. Verwende zuerst `!set_channel`.');
            return;
        }
        const originalChannelId = this.targetChannelId;
        this.targetChannelId = message.channel.id;
        await message.reply('🧪 Teste automatische Wetternachricht...');
        await this.sendScheduledWeather();
        this.targetChannelId = originalChannelId;
    }
    async handleMentionUserCommand(message, args) {
        if (!this.hasAdminPermission(message)) {
            await message.reply('❌ Du benötigst Administrator-Berechtigungen für diesen Befehl.');
            return;
        }
        const userMention = message.mentions.users.first();
        if (!userMention) {
            await message.reply('❌ Bitte erwähne einen Benutzer: `!mention_user @Blair`');
            return;
        }
        this.targetUserId = userMention.id;
        this.targetUserName = userMention.displayName || userMention.username;
        console.log(`Target user set to ${this.targetUserName} (ID: ${this.targetUserId})`);
        await message.reply(`✅ Zielbenutzer gesetzt: ${userMention} (ID: ${userMention.id}). Automatische Erwähnungen aktiviert!`);
    }
    async handleGetUserInfoCommand(message) {
        if (!this.hasAdminPermission(message)) {
            await message.reply('❌ Du benötigst Administrator-Berechtigungen für diesen Befehl.');
            return;
        }
        if (this.targetUserId) {
            await message.reply(`**Aktueller Zielbenutzer:**\nName: ${this.targetUserName}\nID: ${this.targetUserId}\nErwähnungen: ✅ Aktiviert`);
        }
        else {
            await message.reply(`**Aktueller Zielbenutzer:**\nName: ${this.targetUserName}\nID: Nicht gesetzt\nErwähnungen: ⚠️ Fallback (@${this.targetUserName})`);
        }
    }
    async handleHelpCommand(message) {
        const helpText = `
        **Stuttgart Weather Bot Commands:**
        
        \`!stutti\` - Zeigt die 7-Tage Wettervorhersage für Stuttgart
        \`!set_channel\` - Aktiviert automatische Wetterupdates jeden Sonntag 21:00 (Admin)
        \`!remove_schedule\` - Deaktiviert automatische Updates (Admin)
        \`!test_schedule\` - Testet die automatische Nachricht (Admin)
        \`!mention_user @user\` - Setzt Zielbenutzer für Erwähnungen (Admin)
        \`!get_user_info\` - Zeigt aktuellen Zielbenutzer (Admin)
        \`!help_stuttgart\` - Zeigt diese Hilfe
        
        **Automatische Updates:**
        - Jeden Sonntag um 21:00 Uhr wird @Blair automatisch benachrichtigt
        - Mit \`!set_channel\` im gewünschten Kanal aktivieren
        
        **Benötigte Berechtigungen:**
        - Bot muss Nachrichten lesen können
        - Bot muss Nachrichten senden können
        - Bot muss Embeds senden können
        - Bot muss Mitglieder erwähnen können
        `;
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle('🤖 Stuttgart Weather Bot Hilfe')
            .setDescription(helpText)
            .setColor(0x2ecc71);
        await message.reply({ embeds: [embed] });
    }
    hasAdminPermission(message) {
        return message.member?.permissions.has('Administrator') || false;
    }
    setupScheduledTasks() {
        // Schedule for every Sunday at 21:00 (9 PM) Berlin time
        // In node-cron: second minute hour day-of-month month day-of-week
        cron.schedule('0 0 21 * * 0', async () => {
            await this.sendScheduledWeather();
        }, {
            timezone: 'Europe/Berlin'
        });
        console.log('Scheduled Sunday 21:00 weather updates (Berlin time)');
    }
    async sendScheduledWeather() {
        if (!this.targetChannelId) {
            console.warn('No target channel set for scheduled weather update');
            return;
        }
        try {
            const channel = await this.client.channels.fetch(this.targetChannelId);
            if (!channel || !channel.isTextBased()) {
                console.error(`Target channel ${this.targetChannelId} not found or is not a text channel`);
                return;
            }
            // Create mention using stored user ID or fallback to username
            let userMention;
            if (this.targetUserId) {
                userMention = `<@${this.targetUserId}>`;
                console.log(`Using stored user ID ${this.targetUserId} for mention`);
            }
            else {
                userMention = `@${this.targetUserName}`;
                console.log(`Using fallback @${this.targetUserName} mention`);
            }
            // Get weather data
            const forecastData = await this.weatherService.get7DayForecast();
            if (!forecastData) {
                await channel.send('❌ Fehler beim Abrufen der Wetterdaten für die wöchentliche Biergarten-Info.');
                return;
            }
            // Format weather table
            const weatherTable = this.weatherService.formatWeatherTable(forecastData);
            // Create the message with user mention
            const messageContent = `${userMention} Hier die aktuellen Daten zur Biergartensaison in Stuttgart für die nächste Woche!`;
            // Create embed
            const embed = new discord_js_1.EmbedBuilder()
                .setTitle('🍺 Wöchentliche Biergarten-Wettervorhersage Stuttgart')
                .setDescription(weatherTable)
                .setColor(0xf39c12)
                .setFooter({ text: 'Automatische Sonntagsvorhersage • Daten von OpenWeatherMap' });
            await channel.send({ content: messageContent, embeds: [embed] });
            console.log(`Sent scheduled weather update to ${channel.name}`);
        }
        catch (error) {
            console.error('Error sending scheduled weather update:', error);
        }
    }
    async start() {
        const token = process.env.DISCORD_BOT_TOKEN;
        if (!token) {
            throw new Error('DISCORD_BOT_TOKEN environment variable is required');
        }
        await this.client.login(token);
    }
}
// Start the bot
const bot = new StuttgartWeatherBot();
bot.start().catch(console.error);
