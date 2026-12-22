const cityName = document.querySelector("#city");
const btn = document.querySelector("#searchBtn");
const locId = document.querySelector("#loc");
const temp = document.querySelector("#temp");
const timeId = document.querySelector("#time");
const icon = document.querySelector("#icon");
const logOut = document.querySelector("#logOut");

const timeRows = document.querySelectorAll(".next .time");
const hourRow = timeRows[0];   
const tempRow = timeRows[1]; 
const rainRow = timeRows[2];

btn.addEventListener("click" , ()=> { 
    let city = cityName.value.trim();
    getWeather (city);
}) 

document.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        btn.click();
    }
}) 

const BaseURL = `https://geocoding-api.open-meteo.com/v1/search?name=`; 

const getWeather = async (city) => {
    if (!city) return;
    try {
    const res = await fetch(`${BaseURL}${encodeURIComponent(city)}&count=1`);
    const data = await res.json();
    if (!data.results) {
      locId.innerText = "City not found";
      return;
    }
    const { latitude, longitude } = data.results[0];
    const infoData = await fetchWeather(latitude, longitude);
    showWeather(infoData, city);
  } catch (err) {
    console.error(err.message);
    locId.innerText = "Could not load weather";
  }
}

const getStartIndex = (infoData) => {
  const currentHour = infoData.current.time.slice(0, 13);
  const idx = infoData.hourly.time.findIndex(t => t.startsWith(currentHour));
  return idx === -1 ? 0 : idx;
}

const showWeather = (infoData , label) => {
  const { time: times, temperature_2m: temps, rain } = infoData.hourly;
  const startIndex = getStartIndex(infoData);

    locId.innerText = `Location City: ${label}`;
    temp.innerText = `${infoData.current.temperature_2m}.C`;
    timeId.innerText = `${infoData.current.time}`;

    const hourCells = hourRow.children;  
    const tempCells = tempRow.children;  
    const rainCells = rainRow.children;

    for (let i = 0; i < hourCells.length; i++) {
        hourCells[i].innerText = times[startIndex + i].slice(11, 16);
        tempCells[i].innerText = `Temp: ${temps[startIndex + i]}°C`;
        rainCells[i].innerText = `Rain expected : ${infoData.hourly.rain[startIndex + i]}mm`;
    }
}

const fetchWeather = async (lat , lon) => {
  let res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
  `&current=temperature_2m,weather_code` +
  `&hourly=temperature_2m,precipitation_probability,rain,weather_code` +
  `&daily=precipitation_probability_max` +
  `&timezone=auto`);
  
  if (!res.ok) throw new Error("Failed to fetch the weather"); 
  return res.json();
}

const email = localStorage.getItem("userEmail");

function getLiveLocation() {
  if (!navigator.geolocation) {
    locId.innerText = "Location not supported";
    return;
  }

  navigator.geolocation.getCurrentPosition (
    async ({ coords }) => {
    const infoData =  await fetchWeather(coords.latitude , coords.longitude);
    let i = getStartIndex(infoData);
    sendData({
      latitude: coords.latitude,
      longitude:coords.longitude,
      temperature: infoData.current.temperature_2m,
      rainProbability: infoData.hourly.precipitation_probability[i],
      rainMm: infoData.hourly.rain[i],
      thunderstorm: infoData.current.weather_code >=95  ? "Thunderstorm" : "No Thunderstorm",
      Email:email
    })
    },
    (error) => {
      console.error(error.message);
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

getLiveLocation();

const WEBHOOK = import.meta.env.VITE_WEBHOOK_URL;

async function sendData(data) {
  try {
    const response = await fetch(WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    console.log("Sent:", await response.text());
  } catch (error) {
    console.error("Failed:", error.message);
  }
}

const UNSUBSCRIBE_URL = import.meta.env.VITE.UNSUBSCRIBE_URL;

logOut.addEventListener("click", async () => {
  const email = localStorage.getItem("userEmail");

  try {
    await fetch(UNSUBSCRIBE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
      keepalive: true,
    });
  } catch (err) {
    console.error(err.message);
  }

  localStorage.removeItem("userEmail");
  window.location.href = "index.html";
});


const profileName = document.querySelector("#profileName");
profileName.textContent = email || "Guest";

const profileBtn = document.querySelector("#profileBtn");
const profileMenu = document.querySelector("#profileMenu");

function setMenu(open) {
  profileMenu.hidden = !open;
  profileBtn.setAttribute("aria-expanded", open);
}

profileBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  setMenu(profileMenu.hidden);
});


