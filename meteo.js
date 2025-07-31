// Configuration
const API_KEY = '19cf23a9d9cd2e19737e25c7921a83cd'; 
const DEFAULT_CITY = 'Casablanca';
let currentUnit = 'metric'; // metric pour Celsius, imperial pour Fahrenheit
let isDarkMode = false;

// DOM Elements
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const themeToggle = document.getElementById('theme-toggle');
const unitToggle = document.getElementById('unit-toggle');

// Chart instances
let tempChart;
let precipChart;

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    // Check for user's preferred color scheme
    checkPreferredColorScheme();
    
    // Load default city weather
    getLocationAndFetchWeather();
    
    // Event listeners
    searchBtn.addEventListener('click', handleSearch);
    cityInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });
    
    themeToggle.addEventListener('click', toggleTheme);
    unitToggle.addEventListener('click', toggleUnit);
});

// Check user's preferred color scheme
function checkPreferredColorScheme() {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        isDarkMode = true;
        document.documentElement.classList.add('dark');
        themeToggle.querySelector('i').classList.replace('fa-moon', 'fa-sun');
    }
}

// Get user location or use default
function getLocationAndFetchWeather() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                fetchWeatherByCoords(latitude, longitude);
            },
            (error) => {
                console.error('Erreur de géolocalisation:', error);
                fetchWeather(DEFAULT_CITY);
            }
        );
    } else {
        fetchWeather(DEFAULT_CITY);
    }
}

// Handle city search
function handleSearch() {
    const city = cityInput.value.trim();
    if (city) {
        fetchWeather(city);
        cityInput.value = '';
    }
}

// Fetch weather by city name
async function fetchWeather(city) {
    try {
        showLoadingState();
        
        const currentResponse = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?q=${city}&units=${currentUnit}&appid=${API_KEY}&lang=fr`
        );
        
        if (!currentResponse.ok) {
            throw new Error('Ville non trouvée');
        }
        
        const currentData = await currentResponse.json();
        
        // Fetch forecast
        const forecastResponse = await fetch(
            `https://api.openweathermap.org/data/2.5/forecast?q=${city}&units=${currentUnit}&appid=${API_KEY}&lang=fr`
        );
        const forecastData = await forecastResponse.json();
        
        // Update UI with weather data
        updateWeatherUI(currentData, forecastData);
        
    } catch (error) {
        showErrorState(error.message);
    }
}

// Fetch weather by coordinates
async function fetchWeatherByCoords(lat, lon) {
    try {
        showLoadingState();
        
        const currentResponse = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=${currentUnit}&appid=${API_KEY}&lang=fr`
          
        );
        
        if (!currentResponse.ok) {
            throw new Error('Erreur de localisation');
        }
        
        const currentData = await currentResponse.json();
        
        // Fetch forecast
        const forecastResponse = await fetch(
            `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=${currentUnit}&appid=${API_KEY}&lang=fr`       
        );
        const forecastData = await forecastResponse.json();
        
        // Update UI with weather data
        updateWeatherUI(currentData, forecastData);
        
    } catch (error) {
        showErrorState(error.message);
    }
}

// Show loading state
function showLoadingState() {
    document.getElementById('city-name').textContent = 'Chargement...';
    document.getElementById('current-icon').innerHTML = '<i class="fas fa-spinner animate-spin text-5xl"></i>';
    document.getElementById('current-temp').textContent = '';
    document.getElementById('current-description').textContent = '';
}

// Show error state
function showErrorState(message) {
    document.getElementById('city-name').textContent = 'Erreur';
    document.getElementById('current-icon').innerHTML = '<i class="fas fa-exclamation-triangle text-red-500 text-5xl"></i>';
    document.getElementById('current-temp').textContent = '';
    document.getElementById('current-description').textContent = message;
    
    // Clear forecasts and charts
    document.getElementById('hourly-forecast').innerHTML = '';
    document.getElementById('daily-forecast').innerHTML = '';
    if (tempChart) tempChart.destroy();
    if (precipChart) precipChart.destroy();
}

// Update all weather UI
function updateWeatherUI(currentData, forecastData) {
    updateCurrentWeather(currentData);
    updateHourlyForecast(forecastData);
    updateDailyForecast(forecastData);
    updateCharts(forecastData);
    checkForAlerts(currentData);
}

// Update current weather display
function updateCurrentWeather(data) {
    const cityName = `${data.name}, ${data.sys.country}`;
    const temp = Math.round(data.main.temp);
    const description = data.weather[0].description;
    const iconCode = data.weather[0].icon;
    const humidity = data.main.humidity;
    const windSpeed = Math.round(data.wind.speed);
    const pressure = data.main.pressure;
    const feelsLike = Math.round(data.main.feels_like);
    
    // Update DOM
    document.getElementById('city-name').textContent = cityName;
    document.getElementById('current-temp').textContent = `${temp}°${currentUnit === 'metric' ? 'C' : 'F'}`;
    document.getElementById('current-description').textContent = description;
    document.getElementById('current-humidity').textContent = `${humidity}%`;
    document.getElementById('current-wind').textContent = `${windSpeed} ${currentUnit === 'metric' ? 'km/h' : 'mph'}`;
    document.getElementById('current-pressure').textContent = `${pressure} hPa`;
    document.getElementById('current-uv').textContent = feelsLike;
    
    // Set weather icon
    const iconElement = document.getElementById('current-icon');
    iconElement.innerHTML = '';
    const weatherIcon = getWeatherIcon(iconCode);
    iconElement.appendChild(weatherIcon);
    
    // Update date
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('current-date').textContent = now.toLocaleDateString('fr-FR', options);
    
    // Update background based on weather
    updateBackground(data.weather[0].main);
}

function updateHourlyForecast(data) {
    const hourlyForecastSection = document.getElementById('hourly-forecast');
    hourlyForecastSection.innerHTML = '';
    
    const hourlyData = data.list.slice(0, 8);
    
    hourlyData.forEach(item => {
        const time = new Date(item.dt * 1000);
        const hour = time.getHours();
        const temp = Math.round(item.main.temp);
        const iconCode = item.weather[0].icon;
        
        const hourElement = document.createElement('div');
        hourElement.className = 'flex flex-col items-center bg-blue-50 dark:bg-gray-600 rounded-lg p-3 min-w-[80px] transition-all duration-200 hover:scale-105';
        
        // Create elements separately instead of using innerHTML
        const hourText = document.createElement('p');
        hourText.className = 'font-semibold dark:text-white';
        hourText.textContent = `${hour}h`;
        
        const iconContainer = document.createElement('div');
        iconContainer.className = 'my-2';
        iconContainer.appendChild(getWeatherIcon(iconCode, 'text-2xl'));
        
        const tempText = document.createElement('p');
        tempText.className = 'font-bold dark:text-white';
        tempText.textContent = `${temp}°`;
        
        hourElement.appendChild(hourText);
        hourElement.appendChild(iconContainer);
        hourElement.appendChild(tempText);
        
        hourlyForecastSection.appendChild(hourElement);
    });
}

// Update your updateDailyForecast function to this:
function updateDailyForecast(data) {
    const dailyForecastSection = document.getElementById('daily-forecast');
    dailyForecastSection.innerHTML = '';
    
    const dailyData = {};
    
    // Group forecast items by day
    data.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const dayKey = date.toLocaleDateString('fr-FR', { weekday: 'long' });
        
        if (!dailyData[dayKey]) {
            dailyData[dayKey] = {
                temps: [],
                icons: [],
                items: [],
                date: date
            };
        }
        
        dailyData[dayKey].temps.push(item.main.temp);
        dailyData[dayKey].icons.push(item.weather[0].icon);
        dailyData[dayKey].items.push(item);
    });
    
    // Get the days in order (today + next 6 days)
    const today = new Date();
    const daysOrder = [today.toLocaleDateString('fr-FR', { weekday: 'long' })];
    for (let i = 1; i < 7; i++) {
        const nextDay = new Date();
        nextDay.setDate(today.getDate() + i);
        daysOrder.push(nextDay.toLocaleDateString('fr-FR', { weekday: 'long' }));
    }
    
    // Create forecast items for each day in order
    daysOrder.forEach((dayName, index) => {
        if (!dailyData[dayName]) return;
        
        const dayData = dailyData[dayName];
        const avgTemp = Math.round(dayData.temps.reduce((a, b) => a + b, 0) / dayData.temps.length);
        const mostCommonIcon = getMostFrequentIcon(dayData.icons);
        
        // Create day element
        const dayElement = document.createElement('div');
        dayElement.className = 'bg-blue-50 dark:bg-gray-600 rounded-lg overflow-hidden';
        
        // Create header
        const dayHeader = document.createElement('div');
        dayHeader.className = 'flex justify-between items-center p-4 cursor-pointer';
        
        // Left side (day name and icon)
        const leftSide = document.createElement('div');
        leftSide.className = 'flex items-center';
        
        const dayText = document.createElement('span');
        dayText.className = 'font-semibold w-24 dark:text-white';
        dayText.textContent = index === 0 ? 'Aujourd\'hui' : dayName;
        
        const iconContainer = document.createElement('div');
        iconContainer.className = 'mx-4';
        iconContainer.appendChild(mostCommonIcon);
        
        leftSide.appendChild(dayText);
        leftSide.appendChild(iconContainer);
        
        // Right side (temperature and arrow)
        const rightSide = document.createElement('div');
        rightSide.className = 'flex items-center';
        
        const tempText = document.createElement('span');
        tempText.className = 'font-bold dark:text-white';
        tempText.textContent = `${avgTemp}°`;
        
        const arrowIcon = document.createElement('i');
        arrowIcon.className = 'fas fa-chevron-down ml-4 text-gray-500 dark:text-gray-300 transition-transform duration-200';
        
        rightSide.appendChild(tempText);
        rightSide.appendChild(arrowIcon);
        
        // Assemble header
        dayHeader.appendChild(leftSide);
        dayHeader.appendChild(rightSide);
        
        // Create details container
        const detailsContainer = document.createElement('div');
        detailsContainer.className = 'hidden bg-blue-100 dark:bg-gray-700 p-4';
        
        // Add click handler
        dayHeader.addEventListener('click', () => {
            arrowIcon.classList.toggle('rotate-180');
            detailsContainer.classList.toggle('hidden');
            
            if (!detailsContainer.classList.contains('hidden')) {
                if (detailsContainer.innerHTML === '') {
                    populateDayDetails(detailsContainer, dayData.items);
                }
            }
        });
        
        // Assemble day element
        dayElement.appendChild(dayHeader);
        dayElement.appendChild(detailsContainer);
        
        dailyForecastSection.appendChild(dayElement);
    });
}

//Update charts
function updateCharts(data) {
    // Prepare data for charts (next 24 hours)
    const chartData = data.list.slice(0, 8); // 8 entries = 24 hours
    
    const labels = chartData.map(item => {
        const time = new Date(item.dt * 1000);
        return `${time.getHours()}h`;
    });
    
    const temps = chartData.map(item => Math.round(item.main.temp));
    const precip = chartData.map(item => item.pop ? Math.round(item.pop * 100) : 0);
    
    // Chart colors based on theme
    const textColor = isDarkMode ? '#fff' : '#666';
    const gridColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
    const bgColor = isDarkMode ? 'rgba(59, 130, 246, 0.4)' : 'rgba(59, 130, 246, 0.2)';
    const borderColor = isDarkMode ? 'rgba(59, 130, 246, 0.8)' : 'rgba(59, 130, 246, 1)';
    
    // Temperature chart
    const tempCtx = document.getElementById('temp-chart').getContext('2d');
    
    if (tempChart) {
        tempChart.destroy();
    }
    
    tempChart = new Chart(tempCtx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: `Température (°${currentUnit === 'metric' ? 'C' : 'F'})`,
                data: temps,
                backgroundColor: bgColor,
                borderColor: borderColor,
                borderWidth: 2,
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    labels: {
                        color: textColor
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    ticks: {
                        color: textColor
                    },
                    grid: {
                        color: gridColor
                    }
                },
                x: {
                    ticks: {
                        color: textColor
                    },
                    grid: {
                        color: gridColor
                    }
                }
            }
        }
    });
    
    // Precipitation chart
    const precipCtx = document.getElementById('precip-chart').getContext('2d');
    
    if (precipChart) {
        precipChart.destroy();
    }
    
    precipChart = new Chart(precipCtx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Probabilité de précipitation (%)',
                data: precip,
                backgroundColor: isDarkMode ? 'rgba(99, 179, 237, 0.6)' : 'rgba(99, 179, 237, 0.4)',
                borderColor: 'rgba(99, 179, 237, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    labels: {
                        color: textColor
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        color: textColor
                    },
                    grid: {
                        color: gridColor
                    }
                },
                x: {
                    ticks: {
                        color: textColor
                    },
                    grid: {
                        color: gridColor
                    }
                }
            }
        }
    });
}


// Check for weather alerts
function checkForAlerts(data) {
    const weatherAlertsSection = document.getElementById('weather-alerts');
    const alertContent = document.getElementById('alert-content');
    
    // This is a simplified version - actual implementation would depend on the API
    const severeWeather = ['thunderstorm', 'tornado', 'hurricane', 'extreme'];
    
    if (severeWeather.some(condition => data.weather[0].main.toLowerCase().includes(condition))) {
        weatherAlertsSection.classList.remove('hidden');
        alertContent.textContent = `Alerte ${data.weather[0].description}. Soyez prudent!`;
    } else {
        weatherAlertsSection.classList.add('hidden');
    }
}

// Toggle between light/dark mode
function toggleTheme() {
    isDarkMode = !isDarkMode;
    
    // Toggle dark class on the HTML element
    if (isDarkMode) {
        document.documentElement.classList.add('dark');
        themeToggle.querySelector('i').classList.replace('fa-moon', 'fa-sun');
    } else {
        document.documentElement.classList.remove('dark');
        themeToggle.querySelector('i').classList.replace('fa-sun', 'fa-moon');
    }
    
    // Update charts if they exist
    if (tempChart) {
        tempChart.destroy();
        precipChart.destroy();
        const currentCity = document.getElementById('city-name').textContent.split(',')[0].trim();
        if (currentCity) fetchWeather(currentCity);
    }
}

// Toggle between Celsius/Fahrenheit
function toggleUnit() {
    currentUnit = currentUnit === 'metric' ? 'imperial' : 'metric';
    unitToggle.textContent = currentUnit === 'metric' ? '°C / °F' : '°F / °C';
    
    // Refresh weather data with new unit
    const currentCity = document.getElementById('city-name').textContent.split(',')[0].trim();
    if (currentCity) {
        fetchWeather(currentCity);
    }
}

// Update background based on weather
function updateBackground(weatherCondition) {
    const body = document.body;
    
    // Remove all weather classes
    body.classList.remove(
        'from-blue-50', 'to-blue-100',
        'from-gray-100', 'to-gray-300',
        'from-yellow-50', 'to-yellow-100',
        'from-red-50', 'to-red-100',
        'from-purple-50', 'to-purple-100',
        'dark:from-gray-800', 'dark:to-gray-900',
        'dark:from-gray-700', 'dark:to-gray-800',
        'dark:from-yellow-900', 'dark:to-yellow-800',
        'dark:from-red-900', 'dark:to-red-800',
        'dark:from-purple-900', 'dark:to-purple-800'
    );
    
    // Add appropriate classes based on weather
    if (isDarkMode) {
        switch (weatherCondition.toLowerCase()) {
            case 'clear':
                body.classList.add('dark:from-yellow-900', 'dark:to-yellow-800');
                break;
            case 'clouds':
                body.classList.add('dark:from-gray-700', 'dark:to-gray-800');
                break;
            case 'rain':
            case 'drizzle':
                body.classList.add('dark:from-blue-900', 'dark:to-blue-800');
                break;
            case 'thunderstorm':
                body.classList.add('dark:from-purple-900', 'dark:to-purple-800');
                break;
            case 'snow':
                body.classList.add('dark:from-blue-900', 'dark:to-blue-800');
                break;
            default:
                body.classList.add('dark:from-gray-800', 'dark:to-gray-900');
        }
    } else {
        switch (weatherCondition.toLowerCase()) {
            case 'clear':
                body.classList.add('from-yellow-50', 'to-yellow-100');
                break;
            case 'clouds':
                body.classList.add('from-gray-100', 'to-gray-300');
                break;
            case 'rain':
            case 'drizzle':
                body.classList.add('from-blue-50', 'to-blue-100');
                break;
            case 'thunderstorm':
                body.classList.add('from-purple-50', 'to-purple-100');
                break;
            case 'snow':
                body.classList.add('from-blue-50', 'to-blue-100');
                break;
            default:
                body.classList.add('from-blue-50', 'to-blue-100');
        }
    }
}

// Helper function to get weather icon
function getWeatherIcon(iconCode, additionalClasses = 'text-5xl') {
    const icon = document.createElement('i');
    icon.className = `fas ${additionalClasses}`;
    
    // Map OpenWeatherMap icon codes to Font Awesome icons
    const iconMap = {
        '01d': 'fa-sun weather-sunny',
        '01n': 'fa-moon',
        '02d': 'fa-cloud-sun weather-cloudy',
        '02n': 'fa-cloud-moon weather-cloudy',
        '03d': 'fa-cloud weather-cloudy',
        '03n': 'fa-cloud weather-cloudy',
        '04d': 'fa-cloud weather-cloudy',
        '04n': 'fa-cloud weather-cloudy',
        '09d': 'fa-cloud-rain weather-rainy',
        '09n': 'fa-cloud-rain weather-rainy',
        '10d': 'fa-cloud-sun-rain weather-rainy',
        '10n': 'fa-cloud-moon-rain weather-rainy',
        '11d': 'fa-bolt weather-stormy',
        '11n': 'fa-bolt weather-stormy',
        '13d': 'fa-snowflake weather-snowy',
        '13n': 'fa-snowflake weather-snowy',
        '50d': 'fa-smog weather-cloudy',
        '50n': 'fa-smog weather-cloudy'
    };
    
    const iconClass = iconMap[iconCode] || 'fa-cloud weather-cloudy';
    icon.classList.add(...iconClass.split(' '));
    
    return icon;
}

// Helper function to find most frequent weather icon for a day
function getMostFrequentIcon(icons) {
    const frequency = {};
    let maxCount = 0;
    let mostFrequent;
    
    icons.forEach(icon => {
        frequency[icon] = (frequency[icon] || 0) + 1;
        if (frequency[icon] > maxCount) {
            maxCount = frequency[icon];
            mostFrequent = icon;
        }
    });
    
    return getWeatherIcon(mostFrequent, 'text-xl');
}

// Add this function to your code (place it near your other helper functions)
function populateDayDetails(container, dayItems) {
    // Clear existing content
    container.innerHTML = '';
    
    // Create a grid for hourly details
    const grid = document.createElement('div');
    grid.className = 'grid grid-cols-2 md:grid-cols-4 gap-4';
    
    dayItems.forEach(item => {
        const time = new Date(item.dt * 1000);
        const hour = time.getHours();
        const temp = Math.round(item.main.temp);
        const iconCode = item.weather[0].icon;
        const pop = item.pop ? Math.round(item.pop * 100) : 0;
        const humidity = item.main.humidity;
        const windSpeed = Math.round(item.wind.speed);
        
        const hourElement = document.createElement('div');
        hourElement.className = 'flex flex-col items-center p-2 bg-white dark:bg-gray-700 rounded-lg';
        
        hourElement.innerHTML = `
            <p class="font-semibold dark:text-white">${hour}h</p>
            <div class="my-1">${getWeatherIcon(iconCode, 'text-xl').outerHTML}</div>
            <p class="font-bold dark:text-white">${temp}°</p>
            <p class="text-sm text-gray-600 dark:text-gray-300">Précip: ${pop}%</p>
            <p class="text-sm text-gray-600 dark:text-gray-300">Humidité: ${humidity}%</p>
            <p class="text-sm text-gray-600 dark:text-gray-300">Vent: ${windSpeed} ${currentUnit === 'metric' ? 'km/h' : 'mph'}</p>
        `;
        
        grid.appendChild(hourElement);
    });
    
    container.appendChild(grid);
}
