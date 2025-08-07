"""
Discord bot implementation for Stuttgart Weather Bot
"""

import discord
from discord.ext import commands
import logging
from datetime import datetime
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
import pytz
from weather_service import WeatherService

logger = logging.getLogger(__name__)

class WeatherBot(commands.Bot):
    """Discord bot class for weather commands"""
    
    def __init__(self, openweather_api_key: str):
        # Set up bot intents
        intents = discord.Intents.default()
        intents.message_content = True  # Required to read message content
        
        # Initialize bot with command prefix
        super().__init__(
            command_prefix='!',
            intents=intents,
            description='Stuttgart Weather Bot - Get 7-day weather forecasts for Stuttgart'
        )
        
        # Initialize weather service
        self.weather_service = WeatherService(openweather_api_key)
        
        # Initialize scheduler
        self.scheduler = AsyncIOScheduler()
        
        # Target channel and user for scheduled messages
        self.target_channel_id = None  # Will be set when bot joins a guild
        self.target_user_name = "Blair"
        self.target_user_id = None  # Can be set to specific user ID for reliable mentions
        
        # Add commands
        self.add_commands()
    
    def add_commands(self):
        """Add bot commands"""
        
        @self.command(name='stutti')
        async def stutti_weather(ctx):
            """
            Command to get Stuttgart weather forecast
            Usage: !stutti
            """
            logger.info(f"Stuttgart weather command requested by {ctx.author} in {ctx.guild}")
            
            try:
                # Send typing indicator
                async with ctx.typing():
                    # Fetch weather data
                    forecast_data = await self.weather_service.get_7_day_forecast()
                    
                    if forecast_data is None:
                        await ctx.send("❌ Fehler beim Abrufen der Wetterdaten. Bitte versuche es später erneut.")
                        return
                    
                    # Format and send weather table
                    weather_table = self.weather_service.format_weather_table(forecast_data)
                    
                    # Create embed for better presentation
                    embed = discord.Embed(
                        title="🌤️ Stuttgart Wettervorhersage - 7 Tage",
                        description=weather_table,
                        color=0x3498db
                    )
                    embed.set_footer(text="Daten von OpenWeatherMap")
                    
                    await ctx.send(embed=embed)
                    
            except Exception as e:
                logger.error(f"Error processing stuttgart command: {e}")
                await ctx.send("❌ Ein unerwarteter Fehler ist aufgetreten. Bitte versuche es später erneut.")
        
        @self.command(name='help_stuttgart')
        async def help_stuttgart(ctx):
            """
            Help command for Stuttgart weather bot
            """
            help_text = """
            **Stuttgart Weather Bot Commands:**
            
            `!stutti` - Zeigt die 7-Tage Wettervorhersage für Stuttgart
            `!set_channel` - Aktiviert automatische Wetterupdates jeden Sonntag 21:00 (Admin)
            `!remove_schedule` - Deaktiviert automatische Updates (Admin)
            `!test_schedule` - Testet die automatische Nachricht (Admin)
            `!mention_user @user` - Setzt Zielbenutzer für Erwähnungen (Admin)
            `!get_user_info` - Zeigt aktuellen Zielbenutzer (Admin)
            `!help_stuttgart` - Zeigt diese Hilfe
            
            **Automatische Updates:**
            - Jeden Sonntag um 21:00 Uhr wird @Blair automatisch benachrichtigt
            - Mit `!set_channel` im gewünschten Kanal aktivieren
            
            **Benötigte Berechtigungen:**
            - Bot muss Nachrichten lesen können
            - Bot muss Nachrichten senden können
            - Bot muss Embeds senden können
            - Bot muss Mitglieder erwähnen können
            """
            
            embed = discord.Embed(
                title="🤖 Stuttgart Weather Bot Hilfe",
                description=help_text,
                color=0x2ecc71
            )
            
            await ctx.send(embed=embed)
        
        @self.command(name='set_channel')
        @commands.has_permissions(administrator=True)
        async def set_channel(ctx):
            """
            Set the current channel for automatic Sunday weather updates
            Usage: !set_channel
            """
            self.target_channel_id = ctx.channel.id
            logger.info(f"Target channel set to {ctx.channel.name} ({ctx.channel.id})")
            
            await ctx.send(f"✅ Automatische Wetterupdates werden ab sofort jeden Sonntag um 21:00 Uhr in diesem Kanal gesendet!")
        
        @self.command(name='remove_schedule')
        @commands.has_permissions(administrator=True)
        async def remove_schedule(ctx):
            """
            Remove automatic Sunday weather updates
            Usage: !remove_schedule
            """
            self.target_channel_id = None
            logger.info("Automatic weather updates disabled")
            
            await ctx.send("❌ Automatische Wetterupdates wurden deaktiviert.")
        
        @self.command(name='test_schedule')
        @commands.has_permissions(administrator=True)
        async def test_schedule(ctx):
            """
            Test the scheduled weather message in the current channel
            Usage: !test_schedule
            """
            if not self.target_channel_id:
                await ctx.send("❌ Kein Kanal für automatische Updates konfiguriert. Verwende zuerst `!set_channel`.")
                return
                
            # Temporarily set target channel to current channel for testing
            original_channel_id = self.target_channel_id
            self.target_channel_id = ctx.channel.id
            
            await ctx.send("🧪 Teste automatische Wetternachricht...")
            await self.send_scheduled_weather()
            
            # Restore original channel
            self.target_channel_id = original_channel_id
        
        @self.command(name='set_user_id')
        @commands.has_permissions(administrator=True)
        async def set_user_id(ctx, user_id: str):
            """
            Set the target user ID for reliable mentions in automatic notifications
            Usage: !set_user_id 123456789012345678
            """
            try:
                # Validate user ID format
                user_id_int = int(user_id)
                old_id = self.target_user_id
                self.target_user_id = user_id_int
                logger.info(f"Target user ID changed from '{old_id}' to '{user_id_int}'")
                await ctx.send(f"✅ Zielbenutzer-ID geändert zu {user_id_int}. Erwähnungen werden jetzt zuverlässig funktionieren!")
            except ValueError:
                await ctx.send("❌ Ungültige Benutzer-ID. Verwende eine numerische Discord-Benutzer-ID.")
        
        @self.command(name='mention_user')
        @commands.has_permissions(administrator=True)
        async def mention_user(ctx, user: discord.Member):
            """
            Mention a user and get their ID for reliable notifications
            Usage: !mention_user @Blair
            """
            old_id = self.target_user_id
            self.target_user_id = user.id
            self.target_user_name = user.display_name
            logger.info(f"Target user set to {user.display_name} (ID: {user.id})")
            await ctx.send(f"✅ Zielbenutzer gesetzt: {user.mention} (ID: {user.id}). Automatische Erwähnungen aktiviert!")
        
        @self.command(name='get_user_info')
        @commands.has_permissions(administrator=True)
        async def get_user_info(ctx):
            """
            Show current target user information
            Usage: !get_user_info
            """
            if self.target_user_id:
                await ctx.send(f"**Aktueller Zielbenutzer:**\nName: {self.target_user_name}\nID: {self.target_user_id}\nErwähnungen: ✅ Aktiviert")
            else:
                await ctx.send(f"**Aktueller Zielbenutzer:**\nName: {self.target_user_name}\nID: Nicht gesetzt\nErwähnungen: ⚠️ Fallback (@{self.target_user_name})")
    
    async def send_scheduled_weather(self):
        """Send scheduled weather update with Blair ping"""
        if not self.target_channel_id:
            logger.warning("No target channel set for scheduled weather update")
            return
            
        try:
            channel = self.get_channel(self.target_channel_id)
            if not channel:
                logger.error(f"Target channel {self.target_channel_id} not found")
                return
            
            # Check if channel is a text channel
            if not isinstance(channel, discord.TextChannel):
                logger.error(f"Target channel {self.target_channel_id} is not a text channel")
                return
            
            # Create mention using stored user ID or fallback to username
            if self.target_user_id:
                # Use specific user ID for reliable mention
                user_mention = f"<@{self.target_user_id}>"
                logger.info(f"Using stored user ID {self.target_user_id} for mention")
            else:
                # Fallback to @username format (this may not ping but shows the name)
                user_mention = f"@{self.target_user_name}"
                logger.info(f"Using fallback @{self.target_user_name} mention")
            
            # Get weather data
            forecast_data = await self.weather_service.get_7_day_forecast()
            
            if forecast_data is None:
                await channel.send("❌ Fehler beim Abrufen der Wetterdaten für die wöchentliche Biergarten-Info.")
                return
                
            # Format weather table
            weather_table = self.weather_service.format_weather_table(forecast_data)
            
            # Create the message with user mention
            message_content = f"{user_mention} Hier die aktuellen Daten zur Biergartensaison in Stuttgart für die nächste Woche!"
            
            # Create embed
            embed = discord.Embed(
                title="🍺 Wöchentliche Biergarten-Wettervorhersage Stuttgart",
                description=weather_table,
                color=0xf39c12
            )
            embed.set_footer(text="Automatische Sonntagsvorhersage • Daten von OpenWeatherMap")
            
            await channel.send(content=message_content, embed=embed)
            logger.info(f"Sent scheduled weather update to {channel.name}")
            
        except Exception as e:
            logger.error(f"Error sending scheduled weather update: {e}")

    async def on_ready(self):
        """Event triggered when bot is ready"""
        logger.info(f'{self.user} has connected to Discord!')
        logger.info(f'Bot is in {len(self.guilds)} guilds')
        
        # Set bot activity
        activity = discord.Activity(
            type=discord.ActivityType.watching,
            name="Stuttgart weather | !stutti"
        )
        await self.change_presence(activity=activity)
        
        # Start scheduler for Sunday 9 PM CET/CEST updates
        if not self.scheduler.running:
            # Use Europe/Berlin timezone for German time
            berlin_tz = pytz.timezone('Europe/Berlin')
            
            # Schedule for every Sunday at 21:00 (9 PM) Berlin time
            self.scheduler.add_job(
                self.send_scheduled_weather,
                CronTrigger(day_of_week=6, hour=21, minute=0, timezone=berlin_tz),  # Sunday = 6 in CronTrigger
                id='sunday_weather_update'
            )
            
            self.scheduler.start()
            logger.info("Scheduled Sunday 21:00 weather updates (Berlin time)")
    
    async def on_command_error(self, ctx, error):
        """Handle command errors"""
        if isinstance(error, commands.CommandNotFound):
            # Ignore unknown commands
            return
        elif isinstance(error, commands.MissingRequiredArgument):
            await ctx.send("❌ Fehlende Argumente. Verwende `!help_stuttgart` für Hilfe.")
        elif isinstance(error, commands.CommandInvokeError):
            logger.error(f"Command invoke error: {error}")
            await ctx.send("❌ Ein Fehler ist aufgetreten. Bitte versuche es später erneut.")
        else:
            logger.error(f"Unhandled command error: {error}")
            await ctx.send("❌ Ein unerwarteter Fehler ist aufgetreten.")
    
    async def on_message(self, message):
        """Handle incoming messages"""
        # Ignore messages from the bot itself
        if message.author == self.user:
            return
        
        # Process commands
        await self.process_commands(message)
