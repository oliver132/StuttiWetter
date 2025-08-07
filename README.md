# Stuttgart Weather Discord Bot

A Discord bot that displays 7-day weather forecasts for Stuttgart, Germany in a formatted German table.

## Features

- Responds to `!stuttgart` command with 7-day weather forecast
- Displays weather data in German table format with emojis
- Uses OpenWeatherMap API for accurate weather data
- Includes proper error handling and logging
- German day names and weather descriptions

## Prerequisites

1. **Discord Application & Bot**:
   - Go to [Discord Developer Portal](https://discord.com/developers/applications)
   - Create a new application
   - Go to "Bot" section and create a bot
   - Copy the bot token
   - Enable "Message Content Intent" in Bot settings

2. **OpenWeatherMap API Key**:
   - Sign up at [OpenWeatherMap](https://openweathermap.org/api)
   - Get your free API key
   - Note: You may need to wait a few hours for the API key to become active

## Setup Instructions

### 1. Environment Variables

Create a `.env` file in the project root:

```env
DISCORD_BOT_TOKEN=your_discord_bot_token_here
OPENWEATHER_API_KEY=your_openweathermap_api_key_here
