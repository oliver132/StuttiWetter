#!/usr/bin/env python3
"""
Main entry point for the Stuttgart Weather Discord Bot
"""

import os
import logging
from dotenv import load_dotenv
from bot import WeatherBot

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('bot.log'),
        logging.StreamHandler()
    ]
)

logger = logging.getLogger(__name__)

def main():
    """Main function to start the Discord bot"""
    
    # Get required environment variables
    discord_token = os.getenv('DISCORD_BOT_TOKEN')
    openweather_api_key = os.getenv('OPENWEATHER_API_KEY')
    
    if not discord_token:
        logger.error("DISCORD_BOT_TOKEN environment variable is required")
        return
    
    if not openweather_api_key:
        logger.error("OPENWEATHER_API_KEY environment variable is required")
        return
    
    # Create and run the bot
    bot = WeatherBot(openweather_api_key)
    
    try:
        logger.info("Starting Stuttgart Weather Bot...")
        bot.run(discord_token)
    except Exception as e:
        logger.error(f"Failed to start bot: {e}")

if __name__ == "__main__":
    main()
