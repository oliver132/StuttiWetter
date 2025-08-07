# Stuttgart Weather Discord Bot 🍺⛅

A Discord bot that provides 7-day weather forecasts for Stuttgart, Germany in a beautifully formatted German table with beer garden theme. The bot responds to the `!stutti` command and automatically sends weekly weather updates every Sunday at 21:00 Berlin time.

## Features

- **Weather Forecasts**: Displays 7-day weather forecasts for Stuttgart in German
- **Beer Garden Theme**: Weather data presented with beer emojis and German formatting
- **Scheduled Updates**: Automatic Sunday evening weather updates to specified users
- **Admin Commands**: Channel and user management for scheduled notifications
- **German Localization**: Day names and weather descriptions in German
- **Weather Emojis**: Visual weather indicators for better user experience

## Commands

- `!stutti` - Display current 7-day weather forecast for Stuttgart
- `!set-channel` - Set the channel for scheduled weather updates (Admin only)
- `!set-user @username` - Set the user to mention in scheduled updates (Admin only)
- `!toggle-schedule` - Enable/disable scheduled weather updates (Admin only)
- `!status` - Show current bot configuration (Admin only)

## Weather Table Format

The bot displays weather in this German beer garden format:

```
🍺 Biergarten-Wetter Stuttgart - Nächste 7 Tage 🍺

Tag        | Datum      | Wetter      | Temp | Regen | Biergarten
-----------|------------|-------------|------|-------|------------
Montag     | 07.08.2025 | ⛅ Bewölkt  | 22°C |  20%  | ✅ Perfekt
Dienstag   | 08.08.2025 | 🌧️ Regen   | 18°C |  80%  | ❌ Zu nass
...
```

## Setup Instructions

### Prerequisites

1. **Discord Bot Token**: Create a bot at [Discord Developer Portal](https://discord.com/developers/applications)
2. **OpenWeatherMap API Key**: Get a free API key at [OpenWeatherMap](https://openweathermap.org/api)

### Environment Variables

Create a `.env` file with your credentials:

```env
DISCORD_BOT_TOKEN=your_discord_bot_token_here
OPENWEATHER_API_KEY=your_openweather_api_key_here
```

### Discord Bot Permissions

Your bot needs these permissions:
- Send Messages
- Use Slash Commands
- Read Message History
- Message Content Intent (enabled in Discord Developer Portal)

### Installation & Running

#### Option 1: Node.js/TypeScript (Recommended for deployment)

```bash
# Install dependencies
npm install

# Build the TypeScript code
npm run build

# Start the bot
npm start
```

#### Option 2: Python (Development)

```bash
# Install Python dependencies
pip install discord.py python-dotenv requests

# Run the bot
python main.py
```

## Deployment

### Replit Deployment

1. Upload your project to Replit
2. Add your environment variables in the Secrets tab:
   - `DISCORD_BOT_TOKEN`
   - `OPENWEATHER_API_KEY`
3. The bot will automatically build and start

### Other Platforms

The bot works on any platform that supports Node.js:
- Heroku
- Railway
- DigitalOcean App Platform
- AWS EC2
- Google Cloud Run

## Technical Details

### Architecture

- **Language**: TypeScript/Node.js (with Python fallback)
- **Discord Library**: discord.js v14
- **Weather API**: OpenWeatherMap 5-day forecast API (free tier)
- **Scheduling**: node-cron for automated Sunday notifications
- **Location**: Hardcoded Stuttgart coordinates (48.7758°N, 9.1829°E)

### Weather Data Processing

- Uses OpenWeatherMap's free 5-day forecast API
- Groups hourly forecasts into daily summaries
- Extends to 7 days using pattern analysis when needed
- Converts weather conditions to German descriptions
- Maps conditions to appropriate emoji representations

### Scheduling System

- Runs every Sunday at 21:00 Berlin time
- Mentions specified user with German greeting
- Configurable channel and user targeting
- Admin-controlled enable/disable functionality

## Troubleshooting

### Bot Not Responding
1. Verify Discord bot token is correct
2. Check Message Content Intent is enabled in Discord Developer Portal
3. Ensure bot has proper permissions in your Discord server

### Weather Data Issues
1. Verify OpenWeatherMap API key is valid
2. Check API key hasn't exceeded rate limits
3. Ensure internet connectivity for API calls

### Scheduling Problems
1. Verify timezone settings (Europe/Berlin)
2. Check admin permissions for schedule commands
3. Confirm target channel and user are set correctly

## License

MIT License - feel free to modify and use for your own projects.

## Support

If you encounter issues:
1. Check the console logs for error messages
2. Verify all environment variables are set correctly
3. Ensure API keys are valid and not expired
4. Check Discord bot permissions in your server