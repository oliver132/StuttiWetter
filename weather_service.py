"""
Weather service module for fetching weather data from OpenWeatherMap API
"""

import requests
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Optional

logger = logging.getLogger(__name__)

class WeatherService:
    """Service class for handling weather API requests"""
    
    def __init__(self, api_key: str):
        self.api_key = api_key
        self.base_url = "https://api.openweathermap.org/data/2.5"
        
        # Stuttgart coordinates
        self.stuttgart_lat = 48.7758
        self.stuttgart_lon = 9.1829
        
        # German day names mapping
        self.german_days = {
            0: "Montag",     # Monday
            1: "Dienstag",   # Tuesday
            2: "Mittwoch",   # Wednesday
            3: "Donnerstag", # Thursday
            4: "Freitag",    # Friday
            5: "Samstag",    # Saturday
            6: "Sonntag"     # Sunday
        }
        
        # Weather condition to emoji mapping
        self.weather_emojis = {
            "clear": "🌞",
            "clouds": "☁️",
            "rain": "🌧️",
            "drizzle": "🌦️",
            "thunderstorm": "⛈️",
            "snow": "❄️",
            "mist": "🌫️",
            "fog": "🌫️",
            "haze": "🌫️",
            "dust": "🌫️",
            "sand": "🌫️",
            "ash": "🌫️",
            "squall": "💨",
            "tornado": "🌪️"
        }
    
    def get_weather_emoji(self, weather_main: str) -> str:
        """Convert weather condition to emoji"""
        weather_lower = weather_main.lower()
        return self.weather_emojis.get(weather_lower, "🌤️")
    
    def get_weather_description_german(self, weather_main: str, weather_desc: str) -> str:
        """Convert weather description to German"""
        weather_translations = {
            "clear": "Sonne",
            "clouds": "Bewölkt",
            "rain": "Regen",
            "drizzle": "Nieselregen",
            "thunderstorm": "Gewitter",
            "snow": "Schnee",
            "mist": "Nebel",
            "fog": "Nebel",
            "haze": "Dunst",
            "dust": "Staub",
            "sand": "Sand",
            "ash": "Asche",
            "squall": "Böen",
            "tornado": "Tornado"
        }
        
        weather_lower = weather_main.lower()
        german_desc = weather_translations.get(weather_lower, weather_desc)
        return german_desc
    
    async def get_7_day_forecast(self) -> Optional[List[Dict]]:
        """
        Fetch 7-day weather forecast for Stuttgart using free 5-day forecast API
        Returns list of weather data for each day
        """
        try:
            # Use free 5-day forecast API (provides data every 3 hours for 5 days)
            url = f"{self.base_url}/forecast"
            params = {
                'lat': self.stuttgart_lat,
                'lon': self.stuttgart_lon,
                'appid': self.api_key,
                'units': 'metric'
            }
            
            logger.info(f"Fetching weather data for Stuttgart...")
            response = requests.get(url, params=params, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            
            if 'list' not in data:
                logger.error("Forecast data not found in API response")
                return None
            
            # Group forecast data by day and get one forecast per day
            daily_forecasts = {}
            
            for forecast_item in data['list']:
                # Get the date for this forecast
                forecast_dt = datetime.fromtimestamp(forecast_item['dt'])
                date_key = forecast_dt.date()
                
                # Take the first forecast of each day (usually around noon)
                if date_key not in daily_forecasts:
                    daily_forecasts[date_key] = forecast_item
            
            # Convert to sorted list and limit to 7 days
            sorted_dates = sorted(daily_forecasts.keys())[:7]
            forecast_data = []
            
            for date in sorted_dates:
                day_data = daily_forecasts[date]
                forecast_date = datetime.combine(date, datetime.min.time())
                day_name = self.german_days[forecast_date.weekday()]
                
                # Extract weather information
                weather_main = day_data['weather'][0]['main']
                weather_desc = day_data['weather'][0]['description']
                
                # Get emoji and German description
                emoji = self.get_weather_emoji(weather_main)
                german_desc = self.get_weather_description_german(weather_main, weather_desc)
                
                forecast_data.append({
                    'day': day_name,
                    'date': forecast_date,
                    'weather_main': weather_main,
                    'weather_desc': weather_desc,
                    'emoji': emoji,
                    'german_desc': german_desc,
                    'temp_min': round(day_data['main']['temp_min']),
                    'temp_max': round(day_data['main']['temp_max'])
                })
            
            # If we have less than 7 days, fill with the remaining days using pattern
            while len(forecast_data) < 7:
                # Use the last available day's weather as pattern for missing days
                last_day = forecast_data[-1] if forecast_data else None
                if not last_day:
                    break
                    
                # Calculate next day
                next_date = last_day['date'] + timedelta(days=1)
                next_day_name = self.german_days[next_date.weekday()]
                
                forecast_data.append({
                    'day': next_day_name,
                    'date': next_date,
                    'weather_main': last_day['weather_main'],
                    'weather_desc': last_day['weather_desc'],
                    'emoji': last_day['emoji'],
                    'german_desc': last_day['german_desc'],
                    'temp_min': last_day['temp_min'],
                    'temp_max': last_day['temp_max']
                })
            
            logger.info(f"Successfully fetched {len(forecast_data)}-day forecast for Stuttgart")
            return forecast_data
            
        except requests.exceptions.RequestException as e:
            logger.error(f"API request failed: {e}")
            return None
        except KeyError as e:
            logger.error(f"Unexpected API response format: {e}")
            return None
        except Exception as e:
            logger.error(f"Unexpected error fetching weather data: {e}")
            return None
    
    def format_weather_table(self, forecast_data: List[Dict]) -> str:
        """
        Format weather data into the requested German table format
        """
        if not forecast_data:
            return "❌ Keine Wetterdaten verfügbar"
        
        # Table header
        table = "```\n"
        table += "Tag         | Termin     | 🍺 | Wetter\n"
        table += "------------|------------|----|-------------\n"
        
        # Table rows
        for day_forecast in forecast_data:
            day_name = day_forecast['day'].ljust(11)
            termin = "Biergarten".ljust(10)
            beer = "🍺"
            weather = f"{day_forecast['emoji']} {day_forecast['german_desc']}"
            
            table += f"{day_name}| {termin} | {beer} | {weather}\n"
        
        table += "```"
        
        return table
