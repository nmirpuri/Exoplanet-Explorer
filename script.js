
const API_URL = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync";

const query = `
  SELECT TOP 100
    pl_name,
    hostname,
    pl_rade,
    pl_bmasse,
    sy_dist,
    pl_orbper,
    pl_eqt,
    disc_year
  FROM pscomppars
  ORDER BY pl_name
`;

const tableBody = document.getElementById("planet-table");
const status = document.getElementById("status");
const count = document.getElementById("planet-count");
const search = document.getElementById("search");
const refreshButton = document.getElementById("refresh-btn");

let planets = [];

async function loadPlanets() {
  status.textContent = "Connecting to NASA...";
  tableBody.replaceChildren();
  count.textContent = "—";

  try {
    const params = new URLSearchParams({
      query: query,
      format: "json"
    });

    const response = await fetch(`${API_URL}?${params}`);

    if (!response.ok) {
      throw new Error(`NASA API returned ${response.status}`);
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("Unexpected API response");
    }

    planets = data;

    renderPlanets(planets);

    status.textContent = `Successfully loaded ${planets.length} planets from NASA.`;
    count.textContent = planets.length;

  } catch (error) {
    console.error("NASA API Error:", error);

    status.textContent =
      "Unable to retrieve planet data. Please try refreshing.";

    tableBody.replaceChildren();
  }
}

function format(value, decimals = 2) {
  if (value === null || value === undefined || value === "") {
    return "Unknown";
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? number.toLocaleString("en-US", {
        maximumFractionDigits: decimals
      })
    : "Unknown";
}

function renderPlanets(data) {
  tableBody.replaceChildren();

  data.forEach(planet => {
    const row = document.createElement("tr");

    const values = [
      planet.pl_name,
      planet.hostname,
      format(planet.pl_rade),
      format(planet.pl_bmasse),
      format(planet.sy_dist) + " pc",
      format(planet.pl_orbper) + " days",
      format(planet.pl_eqt, 0) + " K",
      format(planet.disc_year, 0)
    ];

    values.forEach(value => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    tableBody.appendChild(row);
  });
}

search.addEventListener("input", () => {
  const term = search.value.toLowerCase().trim();

  const filtered = planets.filter(planet =>
    String(planet.pl_name || "").toLowerCase().includes(term) ||
    String(planet.hostname || "").toLowerCase().includes(term)
  );

  renderPlanets(filtered);

  status.textContent =
    `Showing ${filtered.length} of ${planets.length} planets.`;
});

refreshButton.addEventListener("click", loadPlanets);

loadPlanets();
