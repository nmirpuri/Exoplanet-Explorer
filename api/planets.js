export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "https://nmirpuri.github.io");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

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

  try {
    const params = new URLSearchParams({
      query,
      format: "json"
    });

    const response = await fetch(
      `https://exoplanetarchive.ipac.caltech.edu/TAP/sync?${params}`
    );

    if (!response.ok) {
      throw new Error(`NASA returned ${response.status}`);
    }

    const data = await response.json();

    return res.status(200).json(data);
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: "Unable to retrieve exoplanet data"
    });
  }
}
