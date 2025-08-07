# Stuttgart Weather Discord Bot

## Overview

A Discord bot that provides 7-day weather forecasts for Stuttgart, Germany through a simple command interface. The bot responds to the `!stutti` command and displays weather information in a formatted German table with beer garden theme and weather emojis. Built using the Discord.py library and OpenWeatherMap API for real-time weather data.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Bot Architecture
- **Command-based Discord Bot**: Uses Discord.py with command extensions for structured command handling
- **Modular Design**: Separates concerns with dedicated modules for bot logic, weather services, and main entry point
- **Asynchronous Processing**: Leverages async/await patterns for non-blocking API calls and Discord interactions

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
- **Logging Framework**: Built-in Python logging for debugging and monitoring
- **File System**: Local file logging for persistent error tracking