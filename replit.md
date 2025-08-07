# Stuttgart Weather Discord Bot

## Overview

A Discord bot that provides 7-day weather forecasts for Stuttgart, Germany through a simple command interface. The bot responds to the `!stutti` command and displays weather information in a formatted German table with beer garden theme and weather emojis. Successfully converted to TypeScript/Node.js for server deployment compatibility while maintaining Python fallback. Features automated Sunday 21:00 Berlin time weather notifications to specified users.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Bot Architecture
- **Dual Implementation**: Primary TypeScript/Node.js version (production) with Python fallback (development)
- **TypeScript/Discord.js**: Modern async event-driven architecture with discord.js v14 library
- **Python/Discord.py**: Alternative implementation using Discord.py with command extensions
- **Modular Design**: Separates concerns with dedicated modules for bot logic, weather services, and main entry point
- **Asynchronous Processing**: Leverages async/await patterns for non-blocking API calls and Discord interactions
- **Build System**: TypeScript compilation to JavaScript for deployment compatibility

### Weather Data Integration
- **OpenWeatherMap API**: Primary weather data source using HTTP REST API calls
- **Location-based Queries**: Hardcoded Stuttgart coordinates (48.7758, 9.1829) for consistent location targeting
- **7-day Forecast**: Retrieves extended forecast data for comprehensive weather information

### Localization Features
- **German Language Support**: Implements German day names mapping and localized weather descriptions
- **Weather Visualization**: Maps weather conditions to appropriate emojis for better user experience
- **Formatted Output**: Presents data in structured German table format

### Error Handling & Logging
- **Comprehensive Logging**: File and console logging with different levels for debugging and monitoring
- **Graceful Error Recovery**: Handles API failures, network issues, and invalid responses
- **User Feedback**: Provides meaningful error messages to Discord users when issues occur

### Configuration Management
- **Environment Variables**: Secure storage of API keys and tokens using .env files
- **Validation**: Startup validation ensures required credentials are present before bot initialization

## External Dependencies

### Discord Integration
- **Discord.py Library**: Python wrapper for Discord API interactions
- **Bot Permissions**: Requires Message Content Intent for reading user commands
- **Discord Developer Portal**: Bot token and application management

### Weather API
- **OpenWeatherMap API**: Free tier 5-day forecast API (switched from OneCall API 3.0 due to paid subscription requirement)
- **API Key Authentication**: Requires valid OpenWeatherMap account and API key
- **Rate Limiting**: Subject to OpenWeatherMap's API rate limits and usage policies
- **Data Processing**: Groups hourly forecasts into daily data and extends to 7 days when needed

### Runtime Dependencies
- **Python Environment**: Requires Python 3.x runtime
- **HTTP Requests**: Uses requests library for API communication
- **Environment Management**: python-dotenv for secure configuration loading

### Development Tools
- **Logging Framework**: Built-in logging for both TypeScript (console) and Python implementations
- **Build Tools**: TypeScript compiler (tsc) with npm build scripts for production deployment
- **Development Server**: ts-node for direct TypeScript execution during development
- **File System**: Local file logging for persistent error tracking

## Recent Changes (August 2025)

### Node.js Conversion Complete
- Successfully converted entire project from Python to TypeScript/Node.js
- Maintained feature parity with original Python implementation
- Added npm build system with TypeScript compilation for deployment compatibility
- Both Python and Node.js versions tested and working with live Discord integration
- Automated Sunday 21:00 Berlin time notifications functioning correctly
- All admin commands (set-channel, set-user, toggle-schedule, status) operational

### Deployment Ready
- Project now supports "npm run build" command required for server deployment
- TypeScript builds to dist/ directory with compiled JavaScript
- Environment variables (DISCORD_BOT_TOKEN, OPENWEATHER_API_KEY) properly configured
- README.md created with comprehensive setup and deployment instructions
- Bot successfully tested in live Discord environment with weather API integration