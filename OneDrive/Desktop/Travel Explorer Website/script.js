// Replace with your API keys
const UNSPLASH_ACCESS_KEY = "Ja-R0PqeXAfFJq0pigXw2fHMQghJ1PsfP8_cYPxhI_A";
const WEATHER_API_KEY = "b3cc3d1ab4d1bfc8f6e4b190992cbad3";
const GOOGLE_PLACES_API_KEY = "AIzaSyDwy7Qvha1PTygr3o6BgXphd6PcLIieBEk";


let map; 
let marker;

async function exploreDestination() {
  const destination = document.getElementById("destinationInput").value;
  if (!destination) return alert("Please enter a city!");

  fetchPhotos(destination);
  fetchWeather(destination);
  fetchSuggestions(destination);
  fetchTransport(destination);
}

// Photos (Click = Navigate on Map)
async function fetchPhotos(query) {
  const url = `https://api.unsplash.com/search/photos?query=${query}&per_page=6&client_id=${UNSPLASH_ACCESS_KEY}`;
  const res = await fetch(url);
  const data = await res.json();

  const photosDiv = document.getElementById("photos");
  photosDiv.innerHTML = "";

  data.results.forEach(photo => {
    const img = document.createElement("img");
    img.src = photo.urls.small;
    img.alt = query;

    // On click, animate map to that place
    img.addEventListener("click", () => {
      if (map && marker) {
        map.flyTo(marker.getLatLng(), 12, { animate: true, duration: 2 });
      }
    });

    photosDiv.appendChild(img);
  });
}

// Weather
async function fetchWeather(city) {
  const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${WEATHER_API_KEY}&units=metric`;
  const res = await fetch(url);
  const data = await res.json();
  fetchNearbyPlaces(data.coord.lat, data.coord.lon);

  const weatherDiv = document.getElementById("weather");

  if (data.cod !== 200) {
    weatherDiv.innerHTML = `<p>❌ Error: ${data.message}</p>`;
    return;
  }

  weatherDiv.innerHTML = `
    <h3>${data.name}, ${data.sys.country}</h3>
    <p>${data.weather[0].description}</p>
    <p>🌡 Temp: ${data.main.temp} °C</p>
    <p>💨 Wind: ${data.wind.speed} m/s</p>
  `;

  showMap(data.coord.lat, data.coord.lon, city);
}

// Map with navigation
function showMap(lat, lon, city) {
  if (!map) {
    map = L.map("map").setView([lat, lon], 10);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(map);
  } else {
    map.setView([lat, lon], 10);
  }

  if (marker) {
    marker.remove();
  }

  marker = L.marker([lat, lon]).addTo(map).bindPopup(`<b>${city}</b>`).openPopup();
}

// Suggestions (static example, replace with OpenTripMap API later)
function fetchSuggestions(city) {
  const suggestionsDiv = document.getElementById("suggestions");
  suggestionsDiv.innerHTML = `
    <p>🍽 Famous food in ${city}: Street food, Local Cuisine</p>
    <p>🏨 Recommended hotels: Hotel Sunrise, City Inn</p>
  `;
}

// Transport (static demo, replace with real API later)
function fetchTransport(city) {
  const transportDiv = document.getElementById("transport");
  transportDiv.innerHTML = `
    <p>🚆 Trains available in ${city} (simulated)</p>
    <p>🚌 Bus tracking (simulated)</p>
    <p>✈️ Flights: Check Skyscanner < /p>
    <p>💵 Estimated travel charges: $50 - $200< /p>
    <p>🏨 Average accommodation: $40 - $100 per night</p>
  `;
}
let placeMarkers = []; // store markers so we can clear them later

async function fetchNearbyPlaces(lat, lon) {
  // clear old markers
  placeMarkers.forEach(m => m.remove());
  placeMarkers = [];

  const location = new google.maps.LatLng(lat, lon);

  const request = {
    location: location,
    radius: 2000, // within 2km
    type: ["restaurant", "lodging"] // restaurants & hotels
  };

  const service = new google.maps.places.PlacesService(document.createElement("div"));

  service.nearbySearch(request, async (results, status) => {
    const suggestionsDiv = document.getElementById("suggestions");
    suggestionsDiv.innerHTML = "<h3>Nearby Suggestions:</h3>";

    if (status === google.maps.places.PlacesServiceStatus.OK) {
      for (const place of results) {
        // Text list
        suggestionsDiv.innerHTML += `
          <p>🏨 ${place.name} (${place.types[0]})<br>
          ⭐ Rating: ${place.rating || "N/A"}</p>
        `;

        // Get Unsplash photo
        const photoUrl = await getUnsplashPhoto(place.name + " " + place.types[0]);

        // Add marker with popup photo
        if (place.geometry && place.geometry.location) {
          const lat = place.geometry.location.lat();
          const lng = place.geometry.location.lng();

          const popupContent = `
            <b>${place.name}</b><br>
            ⭐ ${place.rating || "N/A"}<br>
            ${photoUrl ? `<img src="${photoUrl}" width="150" style="margin-top:5px;border-radius:5px;">` : "📷 No image"}
          `;

          const marker = L.marker([lat, lng])
            .addTo(map)
            .bindPopup(popupContent);

          placeMarkers.push(marker);
        }
      }
    } else {
      suggestionsDiv.innerHTML += "<p>No nearby places found.</p>";
    }
  });
}
