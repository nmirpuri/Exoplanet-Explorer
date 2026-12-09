const API_URL = "https://exoplanet-explorer-two.vercel.app/api/planets";

const tableBody = document.getElementById("planet-table");
const status = document.getElementById("status");
const count = document.getElementById("planet-count");
const countFooter = document.getElementById("planet-count-footer");
const search = document.getElementById("search");
const refreshButton = document.getElementById("refresh-btn");

const planetSelect = document.getElementById("planet-select");
const previousButton = document.getElementById("planet-prev");
const nextButton = document.getElementById("planet-next");

let planets = [];
let displayedPlanets = [];
let selectedPlanetIndex = 0;
let sortColumn = null;
let sortAscending = true;

const columns = [
  "pl_name", "hostname", "pl_rade", "pl_bmasse",
  "sy_dist", "pl_orbper", "pl_eqt", "disc_year"
];

function format(value, decimals = 2) {
  if (value === null || value === undefined || value === "") return "Unknown";
  const number = Number(value);
  return Number.isFinite(number)
    ? number.toLocaleString("en-US", { maximumFractionDigits: decimals })
    : "Unknown";
}

function numericValues(key) {
  return planets.map(p => Number(p[key])).filter(Number.isFinite);
}

function updateDashboardStats() {
  const hosts = new Set(planets.map(p => p.hostname).filter(Boolean));
  const distances = numericValues("sy_dist");
  const years = numericValues("disc_year");

  count.textContent = planets.length;
  countFooter.textContent = planets.length;
  document.getElementById("star-count").textContent = hosts.size;

  const averageDistance = distances.length
    ? distances.reduce((sum, value) => sum + value, 0) / distances.length
    : null;
  document.getElementById("average-distance").textContent =
    averageDistance === null ? "—" : format(averageDistance, 1);

  document.getElementById("discovery-years").textContent = years.length
    ? `${Math.min(...years)}–${Math.max(...years)}`
    : "—";
}

function populatePlanetSelector() {
  planetSelect.replaceChildren();
  planets.forEach((planet, index) => {
    const option = document.createElement("option");
    option.value = index;
    option.textContent = planet.pl_name || `Planet ${index + 1}`;
    planetSelect.appendChild(option);
  });
}

function getPlanetAppearance(planet) {
  const radius = Number(planet.pl_rade);
  const temperature = Number(planet.pl_eqt);

  let hue = 205;
  if (Number.isFinite(temperature)) {
    if (temperature > 1200) hue = 12;
    else if (temperature > 700) hue = 32;
    else if (temperature > 400) hue = 45;
    else if (temperature < 220) hue = 190;
    else hue = 205;
  }

  const saturation = Number.isFinite(radius) && radius > 5 ? 48 : 68;
  return { hue, saturation };
}

function classifyPlanet(radius) {
  if (!Number.isFinite(radius)) {
    return ["Unknown radius", "The catalogue does not list a radius for this planet."];
  }
  if (radius < 0.8) return ["Sub-Earth", "Smaller than Earth by measured radius."];
  if (radius < 1.25) return ["Earth-sized", "Similar in radius to our own planet."];
  if (radius < 2) return ["Super-Earth", "Larger than Earth, but smaller than Neptune-sized worlds."];
  if (radius < 6) return ["Neptune-sized", "A larger world with a radius in the mini-Neptune to Neptune range."];
  return ["Gas giant", "A giant planet with a radius several times Earth's."];
}

function selectPlanet(index) {
  if (!planets.length) return;
  selectedPlanetIndex = (index + planets.length) % planets.length;
  const planet = planets[selectedPlanetIndex];
  const radius = Number(planet.pl_rade);
  const appearance = getPlanetAppearance(planet);
  const [classification, description] = classifyPlanet(radius);

  planetSelect.value = String(selectedPlanetIndex);

  document.getElementById("system-tag").textContent =
    `WORLD ${(selectedPlanetIndex + 1).toString().padStart(3, "0")}`;
  document.getElementById("visual-planet-name").textContent = planet.pl_name || "Unnamed planet";
  document.getElementById("visual-planet-host").textContent =
    `HOST STAR / ${planet.hostname || "Unknown"}`;
  document.getElementById("selected-planet-name").textContent = planet.pl_name || "Unnamed planet";
  document.getElementById("selected-planet-host").textContent =
    `Orbits ${planet.hostname || "an unknown host star"}`;
  document.getElementById("selected-planet-year").textContent =
    planet.disc_year ? `DISCOVERED ${planet.disc_year}` : "YEAR UNKNOWN";

  document.getElementById("detail-radius").textContent = format(planet.pl_rade);
  document.getElementById("detail-mass").textContent = format(planet.pl_bmasse);
  document.getElementById("detail-distance").textContent = format(planet.sy_dist);
  document.getElementById("detail-orbit").textContent = format(planet.pl_orbper);
  document.getElementById("detail-temp").textContent = format(planet.pl_eqt, 0);
  document.getElementById("detail-year").textContent = format(planet.disc_year, 0);

  const sphere = document.getElementById("selected-planet");
  sphere.style.setProperty("--planet-hue", appearance.hue);
  sphere.style.setProperty("--planet-saturation", `${appearance.saturation}%`);
  const visualSize = Number.isFinite(radius)
    ? Math.max(105, Math.min(190, 115 + Math.log2(Math.max(radius, 0.1)) * 17))
    : 135;
  sphere.style.width = `${visualSize}px`;
  sphere.style.height = `${visualSize}px`;

  document.getElementById("planet-position").textContent =
    `${selectedPlanetIndex + 1} / ${planets.length}`;

  document.getElementById("radius-planet-label").textContent = planet.pl_name || "Selected";
  document.getElementById("radius-value").textContent =
    Number.isFinite(radius) ? `${format(radius, 2)}×` : "Unknown";
  const radiusPercent = Number.isFinite(radius)
    ? Math.max(2, Math.min(100, radius / 10 * 100))
    : 0;
  document.getElementById("radius-fill").style.width = `${radiusPercent}%`;
  document.getElementById("radius-description").textContent =
    Number.isFinite(radius)
      ? `${planet.pl_name} has about ${format(radius, 2)} times Earth's radius.`
      : "A radius measurement is not available for this planet.";

  document.getElementById("planet-class").textContent = classification;
  document.getElementById("planet-class-description").textContent = description;
  document.getElementById("insight-host").textContent = planet.hostname || "Unknown host star";
  document.getElementById("host-description").textContent =
    `Planetary system containing ${planet.pl_name || "this world"}.`;
  document.getElementById("insight-status").textContent = "● PLANET LOADED";

  renderPlanets(displayedPlanets);
}

function renderPlanets(data) {
  tableBody.replaceChildren();

  if (!data.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 8;
    cell.className = "loading-cell";
    cell.textContent = "No planets match your search.";
    row.appendChild(cell);
    tableBody.appendChild(row);
    return;
  }

  data.forEach(planet => {
    const row = document.createElement("tr");
    if (planets[selectedPlanetIndex] === planet) row.classList.add("selected-table-row");

    const values = [
      planet.pl_name || "Unknown",
      planet.hostname || "Unknown",
      format(planet.pl_rade),
      format(planet.pl_bmasse),
      `${format(planet.sy_dist)} pc`,
      `${format(planet.pl_orbper)} days`,
      `${format(planet.pl_eqt, 0)} K`,
      format(planet.disc_year, 0)
    ];

    values.forEach(value => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    row.tabIndex = 0;
    row.setAttribute("role", "button");
    row.setAttribute("aria-label", `Explore ${planet.pl_name || "planet"}`);
    const openPlanet = () => {
      const index = planets.indexOf(planet);
      if (index >= 0) {
        selectPlanet(index);
        document.getElementById("observatory").scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    row.addEventListener("click", openPlanet);
    row.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openPlanet();
      }
    });
    tableBody.appendChild(row);
  });
}

function applySearch() {
  const term = search.value.toLowerCase().trim();
  displayedPlanets = planets.filter(planet =>
    String(planet.pl_name || "").toLowerCase().includes(term) ||
    String(planet.hostname || "").toLowerCase().includes(term)
  );

  if (sortColumn !== null) sortDisplayedPlanets();
  else renderPlanets(displayedPlanets);

  status.textContent = `Showing ${displayedPlanets.length} of ${planets.length} planets.`;
}

function sortPlanets(columnIndex) {
  const column = columns[columnIndex];
  if (sortColumn === column) sortAscending = !sortAscending;
  else {
    sortColumn = column;
    sortAscending = true;
  }
  sortDisplayedPlanets();
}

function sortDisplayedPlanets() {
  displayedPlanets.sort((a, b) => {
    const first = a[sortColumn];
    const second = b[sortColumn];
    if (first == null || first === "") return 1;
    if (second == null || second === "") return -1;

    const firstNumber = Number(first);
    const secondNumber = Number(second);
    const comparison = Number.isFinite(firstNumber) && Number.isFinite(secondNumber)
      ? firstNumber - secondNumber
      : String(first).localeCompare(String(second));

    return sortAscending ? comparison : -comparison;
  });
  renderPlanets(displayedPlanets);
}

async function loadPlanets() {
  status.textContent = "Connecting to NASA...";
  tableBody.replaceChildren();
  count.textContent = "—";
  countFooter.textContent = "—";
  refreshButton.disabled = true;

  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error(`API returned ${response.status}`);

    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("Unexpected API response");

    planets = data;
    displayedPlanets = [...planets];
    sortColumn = null;
    sortAscending = true;

    updateDashboardStats();
    populatePlanetSelector();
    renderPlanets(displayedPlanets);

    if (planets.length) selectPlanet(0);
    status.textContent = `Successfully loaded ${planets.length} planets from NASA.`;
  } catch (error) {
    console.error("Exoplanet API error:", error);
    status.textContent = "Unable to retrieve planet data. Please try refreshing.";
    tableBody.replaceChildren();
    count.textContent = "0";
    countFooter.textContent = "0";
    document.getElementById("insight-status").textContent = "● DATA UNAVAILABLE";
  } finally {
    refreshButton.disabled = false;
  }
}

search.addEventListener("input", applySearch);
refreshButton.addEventListener("click", loadPlanets);
planetSelect.addEventListener("change", () => selectPlanet(Number(planetSelect.value)));
previousButton.addEventListener("click", () => selectPlanet(selectedPlanetIndex - 1));
nextButton.addEventListener("click", () => selectPlanet(selectedPlanetIndex + 1));

loadPlanets();
