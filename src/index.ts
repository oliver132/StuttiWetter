import { Client, GatewayIntentBits, EmbedBuilder, TextChannel } from 'discord.js';
import * as cron from 'node-cron';
import dotenv from 'dotenv';
import { WeatherService } from './weatherService';

dotenv.config();

class StuttgartWeatherBot {
    private client: Client;
    private weatherService: WeatherService;
    private targetChannelId: string | null = null;
    private targetUserName: string = 'Blair';
    private targetUserId: string | null = null;

    constructor() {
        this.client = new Client({
            intents: [
                GatewayIntentBits.Guilds,
                GatewayIntentBits.GuildMessages,
                GatewayIntentBits.MessageContent
            ]
        });

        const openWeatherApiKey = process.env.OPENWEATHER_API_KEY;
        if (!openWeatherApiKey) {
            throw new Error('OPENWEATHER_API_KEY environment variable is required');
        }

        this.weatherService = new WeatherService(openWeatherApiKey);
        this.setupEventHandlers();
        this.setupScheduledTasks();
    }

    private setupEventHandlers(): void {
        this.client.once('ready', () => {
            console.log(`${this.client.user?.tag} has connected to Discord!`);
            console.log(`Bot is in ${this.client.guilds.cache.size} guilds`);
            
            // Set bot activity
            this.client.user?.setActivity('Stuttgart weather | !stutti', { type: 3 });
        });

        this.client.on('messageCreate', async (message) => {
            if (message.author.bot) return;

            const prefix = '!';
            if (!message.content.startsWith(prefix)) return;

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
            } catch (error) {
                console.error('Command error:', error);
                await message.reply('❌ Ein Fehler ist aufgetreten. Bitte versuche es später erneut.');
            }
        });
    }

    private async handleStuttiCommand(message: any): Promise<void> {
        console.log(`Stuttgart weather command requested by ${message.author.tag} in ${message.guild?.name}`);
        
        await message.channel.sendTyping();
        
        const forecastData = await this.weatherService.get7DayForecast();
        
        if (!forecastData) {
            await message.reply('❌ Fehler beim Abrufen der Wetterdaten. Bitte versuche es später erneut.');
            return;
        }
        
        const weatherTable = this.weatherService.formatWeatherTable(forecastData);
        
        const embed = new EmbedBuilder()
            .setTitle('🌤️ Stuttgart Wettervorhersage - 7 Tage')
            .setDescription(weatherTable)
            .setColor(0x3498db)
            .setFooter({ text: 'Daten von OpenWeatherMap' });
        
        await message.reply({ embeds: [embed] });
    }

    private async handleSetChannelCommand(message: any): Promise<void> {
        if (!this.hasAdminPermission(message)) {
            await message.reply('❌ Du benötigst Administrator-Berechtigungen für diesen Befehl.');
            return;
        }

        this.targetChannelId = message.channel.id;
        console.log(`Target channel set to ${message.channel.name} (${message.channel.id})`);
        
        await message.reply('✅ Automatische Wetterupdates werden ab sofort jeden Sonntag um 21:00 Uhr in diesem Kanal gesendet!');
    }

    private async handleRemoveScheduleCommand(message: any): Promise<void> {
        if (!this.hasAdminPermission(message)) {
            await message.reply('❌ Du benötigst Administrator-Berechtigungen für diesen Befehl.');
            return;
        }

        this.targetChannelId = null;
        console.log('Automatic weather updates disabled');
        
        await message.reply('❌ Automatische Wetterupdates wurden deaktiviert.');
    }

    private async handleTestScheduleCommand(message: any): Promise<void> {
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

    private async handleMentionUserCommand(message: any, args: string[]): Promise<void> {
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

    private async handleGetUserInfoCommand(message: any): Promise<void> {
        if (!this.hasAdminPermission(message)) {
            await message.reply('❌ Du benötigst Administrator-Berechtigungen für diesen Befehl.');
            return;
        }

        if (this.targetUserId) {
            await message.reply(`**Aktueller Zielbenutzer:**\nName: ${this.targetUserName}\nID: ${this.targetUserId}\nErwähnungen: ✅ Aktiviert`);
        } else {
            await message.reply(`**Aktueller Zielbenutzer:**\nName: ${this.targetUserName}\nID: Nicht gesetzt\nErwähnungen: ⚠️ Fallback (@${this.targetUserName})`);
        }
    }

    private async handleHelpCommand(message: any): Promise<void> {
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

        const embed = new EmbedBuilder()
            .setTitle('🤖 Stuttgart Weather Bot Hilfe')
            .setDescription(helpText)
            .setColor(0x2ecc71);

        await message.reply({ embeds: [embed] });
    }

    private hasAdminPermission(message: any): boolean {
        return message.member?.permissions.has('Administrator') || false;
    }

    private setupScheduledTasks(): void {
        // Schedule for every Sunday at 21:00 (9 PM) Berlin time
        // In node-cron: second minute hour day-of-month month day-of-week
        cron.schedule('0 0 21 * * 0', async () => {
            await this.sendScheduledWeather();
        }, {
            timezone: 'Europe/Berlin'
        });
        
        console.log('Scheduled Sunday 21:00 weather updates (Berlin time)');
    }

    private async sendScheduledWeather(): Promise<void> {
        if (!this.targetChannelId) {
            console.warn('No target channel set for scheduled weather update');
            return;
        }

        try {
            const channel = await this.client.channels.fetch(this.targetChannelId) as TextChannel;
            if (!channel || !channel.isTextBased()) {
                console.error(`Target channel ${this.targetChannelId} not found or is not a text channel`);
                return;
            }

            // Create mention using stored user ID or fallback to username
            let userMention: string;
            if (this.targetUserId) {
                userMention = `<@${this.targetUserId}>`;
                console.log(`Using stored user ID ${this.targetUserId} for mention`);
            } else {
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
            const embed = new EmbedBuilder()
                .setTitle('🍺 Wöchentliche Biergarten-Wettervorhersage Stuttgart')
                .setDescription(weatherTable)
                .setColor(0xf39c12)
                .setFooter({ text: 'Automatische Sonntagsvorhersage • Daten von OpenWeatherMap' });
            
            await channel.send({ content: messageContent, embeds: [embed] });
            console.log(`Sent scheduled weather update to ${channel.name}`);
            
        } catch (error) {
            console.error('Error sending scheduled weather update:', error);
        }
    }

    public async start(): Promise<void> {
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