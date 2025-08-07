import axios from 'axios';

interface WeatherData {
    day: string;
    date: Date;
    weatherMain: string;
    weatherDesc: string;
    emoji: string;
    germanDesc: string;
    tempMin: number;
    tempMax: number;
}

export class WeatherService {
    private apiKey: string;
    private baseUrl: string = 'https://api.openweathermap.org/data/2.5';
    private stuttgartLat: number = 48.7758;
    private stuttgartLon: number = 9.1829;
    
    private germanDays: { [key: number]: string } = {
        0: 'Sonntag',
        1: 'Montag',
        2: 'Dienstag', 
        3: 'Mittwoch',
        4: 'Donnerstag',
        5: 'Freitag',
        6: 'Samstag'
    };
    
    private weatherEmojis: { [key: string]: string } = {
        'clear': '🌞',
        'clouds': '☁️',
        'rain': '🌧️',
        'drizzle': '🌦️',
        'thunderstorm': '⛈️',
        'snow': '❄️',
        'mist': '🌫️',
        'fog': '🌫️',
        'haze': '🌫️',
        'dust': '🌫️',
        'sand': '🌫️',
        'ash': '🌫️',
        'squall': '💨',
        'tornado': '🌪️'
    };
    
    private weatherTranslations: { [key: string]: string } = {
        'clear': 'Sonne',
        'clouds': 'Bewölkt',
        'rain': 'Regen',
        'drizzle': 'Nieselregen',
        'thunderstorm': 'Gewitter',
        'snow': 'Schnee',
        'mist': 'Nebel',
        'fog': 'Nebel',
        'haze': 'Dunst',
        'dust': 'Staub',
        'sand': 'Sand',
        'ash': 'Asche',
        'squall': 'Böen',
        'tornado': 'Tornado'
    };

    constructor(apiKey: string) {
        this.apiKey = apiKey;
    }

    private getWeatherEmoji(weatherMain: string): string {
        const weatherLower = weatherMain.toLowerCase();
        return this.weatherEmojis[weatherLower] || '🌤️';
    }

    private getWeatherDescriptionGerman(weatherMain: string): string {
        const weatherLower = weatherMain.toLowerCase();
        return this.weatherTranslations[weatherLower] || weatherMain;
    }

    public async get7DayForecast(): Promise<WeatherData[] | null> {
        try {
            // Use free 5-day forecast API (provides data every 3 hours for 5 days)
            const url = `${this.baseUrl}/forecast`;
            const params = {
                lat: this.stuttgartLat,
                lon: this.stuttgartLon,
                appid: this.apiKey,
                units: 'metric'
            };

            console.log('Fetching weather data for Stuttgart...');
            const response = await axios.get(url, { params, timeout: 10000 });
            
            if (!response.data.list) {
                console.error('Forecast data not found in API response');
                return null;
            }

            // Group forecast data by day and get one forecast per day
            const dailyForecasts: { [key: string]: any } = {};
            
            for (const forecastItem of response.data.list) {
                const forecastDt = new Date(forecastItem.dt * 1000);
                const dateKey = forecastDt.toDateString();
                
                // Take the first forecast of each day (usually around noon)
                if (!dailyForecasts[dateKey]) {
                    dailyForecasts[dateKey] = forecastItem;
                }
            }

            // Convert to sorted list and limit to 7 days
            const sortedDates = Object.keys(dailyForecasts).sort();
            const forecastData: WeatherData[] = [];
            
            for (let i = 0; i < Math.min(sortedDates.length, 7); i++) {
                const dateKey = sortedDates[i];
                const dayData = dailyForecasts[dateKey];
                const forecastDate = new Date(dateKey);
                const dayName = this.germanDays[forecastDate.getDay()];
                
                // Extract weather information
                const weatherMain = dayData.weather[0].main;
                const weatherDesc = dayData.weather[0].description;
                
                // Get emoji and German description
                const emoji = this.getWeatherEmoji(weatherMain);
                const germanDesc = this.getWeatherDescriptionGerman(weatherMain);
                
                forecastData.push({
                    day: dayName,
                    date: forecastDate,
                    weatherMain,
                    weatherDesc,
                    emoji,
                    germanDesc,
                    tempMin: Math.round(dayData.main.temp_min),
                    tempMax: Math.round(dayData.main.temp_max)
                });
            }

            // If we have less than 7 days, fill with the remaining days using pattern
            while (forecastData.length < 5) {
                const lastDay = forecastData[forecastData.length - 1];
                if (!lastDay) break;
                
                // Calculate next day
                const nextDate = new Date(lastDay.date);
                nextDate.setDate(nextDate.getDate() + 1);
                const nextDayName = this.germanDays[nextDate.getDay()];
                
                forecastData.push({
                    day: nextDayName,
                    date: nextDate,
                    weatherMain: lastDay.weatherMain,
                    weatherDesc: lastDay.weatherDesc,
                    emoji: lastDay.emoji,
                    germanDesc: lastDay.germanDesc,
                    tempMin: lastDay.tempMin,
                    tempMax: lastDay.tempMax
                });
            }

            console.log(`Successfully fetched ${forecastData.length}-day forecast for Stuttgart`);
            return forecastData;
            
        } catch (error) {
            if (axios.isAxiosError(error)) {
                console.error('API request failed:', error.message);
            } else {
                console.error('Unexpected error fetching weather data:', error);
            }
            return null;
        }
    }

    public formatWeatherTable(forecastData: WeatherData[]): string {
        if (!forecastData || forecastData.length === 0) {
            return '❌ Keine Wetterdaten verfügbar';
        }

        // Table header
        let table = '```\n';
        table += 'Tag         | Termin     | 🍺 | Wetter\n';
        table += '------------|------------|----|-------------\n';
        
        // Table rows
        for (const dayForecast of forecastData) {
            const dayName = dayForecast.day.padEnd(11);
            const termin = 'Biergarten'.padEnd(10);
            const beer = '🍺';
            const weather = `${dayForecast.emoji} ${dayForecast.germanDesc}`;
            
            table += `${dayName}| ${termin} | ${beer} | ${weather}\n`;
        }
        
        table += '```';
        
        return table;
    }
}