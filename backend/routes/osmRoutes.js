
const express = require("express");
const router = express.Router();
const OSMCache = require("../models/OSMCache");

// =====================================================
// CONFIGURATION
// =====================================================

const OVERPASS_URLS = [
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.private.coffee/api/interpreter"
];

const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

const responseMetadata = {
  attribution: "© OpenStreetMap contributors",
  license: "Open Database License (ODbL)"
};

// =====================================================
// VALIDATE LOCATION
// =====================================================

const validateLocation = (lat, lon, radius) => {
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return "Valid latitude and longitude are required.";
  }

  if (!Number.isInteger(radius) || radius < 1000 || radius > 10000) {
    return "Radius must be between 1000 and 10000 metres.";
  }

  return null;
};

// =====================================================
// FETCH DATA FROM OVERPASS WITH FALLBACK
// =====================================================

const fetchFromOverpass = async (query) => {
  let lastError;

  for (const url of OVERPASS_URLS) {
    try {
      console.log(`Trying Overpass server: ${url}`);

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
          "User-Agent": "TravelGenie/1.0 (Student Tourism Project)"
        },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(90000)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result = await response.json();

      if (result.remark) {
        throw new Error(result.remark);
      }

      console.log("Overpass request successful.");

      return result.elements || [];

    } catch (error) {
      lastError = error;

      console.error(
        `Overpass server failed (${url}):`,
        error.message
      );
    }
  }

  throw new Error(
    `All Overpass servers failed. Last error: ${lastError?.message}`
  );
};

// =====================================================
// GET CACHED DATA
// =====================================================

const getCachedData = async (cacheKey) => {
  return await OSMCache.findOne({
    cacheKey,
    expiresAt: { $gt: new Date() }
  });
};

// =====================================================
// SAVE DATA TO MONGODB CACHE
// =====================================================

const saveCache = async ({
  cacheKey,
  latitude,
  longitude,
  radius,
  attractions
}) => {
  const fetchedAt = new Date();

  const expiresAt = new Date(
    fetchedAt.getTime() + CACHE_DURATION
  );

  await OSMCache.findOneAndUpdate(
    { cacheKey },
    {
      cacheKey,
      latitude,
      longitude,
      radius,
      attractions,
      fetchedAt,
      expiresAt
    },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true
    }
  );
};

// =====================================================
// NORMALIZE ATTRACTIONS
// =====================================================

const normalizeAttractions = (elements) => {
  const seen = new Set();

  return elements
    .filter((place) => place.tags?.name)
    .map((place) => {
      const latitude = place.lat ?? place.center?.lat;
      const longitude = place.lon ?? place.center?.lon;

      if (latitude == null || longitude == null) {
        return null;
      }

      const uniqueKey = `${place.type}_${place.id}`;

      if (seen.has(uniqueKey)) {
        return null;
      }

      seen.add(uniqueKey);

      const tags = place.tags;

      let category = "other";

      if (tags.tourism === "museum") {
        category = "museum";
      } else if (tags.tourism === "attraction") {
        category = "attraction";
      } else if (tags.tourism === "viewpoint") {
        category = "viewpoint";
      } else if (tags.historic) {
        category = "historic";
      }

      return {
        name: tags.name,
        category,
        latitude,
        longitude,
        osmType: place.type,
        osmId: place.id,
        tags
      };
    })
    .filter(Boolean);
};

// =====================================================
// NORMALIZE POTENTIAL HIDDEN GEMS
// =====================================================

const normalizeHiddenGems = (elements) => {
  const seen = new Set();

  return elements
    .filter((place) => place.tags?.name)
    .map((place) => {
      const latitude = place.lat ?? place.center?.lat;
      const longitude = place.lon ?? place.center?.lon;

      if (latitude == null || longitude == null) {
        return null;
      }

      const tags = place.tags;

      const uniqueKey = `${place.type}_${place.id}`;

      if (seen.has(uniqueKey)) {
        return null;
      }

      seen.add(uniqueKey);

      let category = "heritage";

      if (tags.waterway === "waterfall") {
        category = "waterfall";
      } else if (tags.natural === "beach") {
        category = "beach";
      } else if (tags.tourism === "viewpoint") {
        category = "viewpoint";
      } else if (tags.leisure === "nature_reserve") {
        category = "nature reserve";
      } else if (tags.natural === "peak") {
        category = "mountain peak";
      } else if (tags.natural === "spring") {
        category = "natural spring";
      }

      return {
        name: tags.name,
        category,
        latitude,
        longitude,
        osmType: place.type,
        osmId: place.id,
        tags
      };
    })
    .filter(Boolean);
};

// =====================================================
// API 1: GET ATTRACTIONS
// GET /api/osm/attractions?lat=12.2958&lon=76.6394&radius=5000
// =====================================================

router.get("/attractions", async (req, res) => {
  try {
    const lat = parseFloat(req.query.lat);
    const lon = parseFloat(req.query.lon);
    const radius = parseInt(req.query.radius, 10) || 5000;

    const validationError = validateLocation(lat, lon, radius);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    const roundedLat = Number(lat.toFixed(3));
    const roundedLon = Number(lon.toFixed(3));

    const cacheKey =
      `attractions_${roundedLat}_${roundedLon}_${radius}`;

    // Check MongoDB cache
    const cachedData = await getCachedData(cacheKey);

    if (cachedData) {
      return res.status(200).json({
        success: true,
        cached: true,
        count: cachedData.attractions.length,
        ...responseMetadata,
        data: cachedData.attractions
      });
    }

    // Overpass query
    const query = `
      [out:json][timeout:30];
      (
        nwr(around:${radius},${lat},${lon})
          ["tourism"~"^(attraction|museum|viewpoint)$"];

        nwr(around:${radius},${lat},${lon})
          ["historic"];
      );
      out center tags;
    `;

    const elements = await fetchFromOverpass(query);

    const attractions = normalizeAttractions(elements);

    // Save results in MongoDB
    await saveCache({
      cacheKey,
      latitude: roundedLat,
      longitude: roundedLon,
      radius,
      attractions
    });

    return res.status(200).json({
      success: true,
      cached: false,
      count: attractions.length,
      ...responseMetadata,
      data: attractions
    });

  } catch (error) {
    console.error("Attractions API Error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Unable to retrieve attractions from OpenStreetMap.",
      error: error.message
    });
  }
});

// =====================================================
// API 2: GET POTENTIAL HIDDEN GEMS
// GET /api/osm/hidden-gems?lat=13.85&lon=74.63&radius=5000
// =====================================================

router.get("/hidden-gems", async (req, res) => {
  try {
    const lat = parseFloat(req.query.lat);
    const lon = parseFloat(req.query.lon);
    const radius = parseInt(req.query.radius, 10) || 5000;

    const validationError = validateLocation(lat, lon, radius);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    const roundedLat = Number(lat.toFixed(3));
    const roundedLon = Number(lon.toFixed(3));

    const cacheKey =
      `hidden_${roundedLat}_${roundedLon}_${radius}`;

    // Check MongoDB cache
    const cachedData = await getCachedData(cacheKey);

    if (cachedData) {
      return res.status(200).json({
        success: true,
        cached: true,
        count: cachedData.attractions.length,
        ...responseMetadata,
        data: cachedData.attractions
      });
    }

    // Overpass query for potential hidden gems
    const query = `
      [out:json][timeout:30];
      (
        nwr(around:${radius},${lat},${lon})
          ["waterway"="waterfall"];

        nwr(around:${radius},${lat},${lon})
          ["natural"="beach"];

        nwr(around:${radius},${lat},${lon})
          ["tourism"="viewpoint"];

        nwr(around:${radius},${lat},${lon})
          ["leisure"="nature_reserve"];

        nwr(around:${radius},${lat},${lon})
          ["natural"~"^(peak|spring)$"];

        nwr(around:${radius},${lat},${lon})
          ["historic"];
      );
      out center tags;
    `;

    const elements = await fetchFromOverpass(query);

    const hiddenGems = normalizeHiddenGems(elements);

    // Save results in MongoDB
    await saveCache({
      cacheKey,
      latitude: roundedLat,
      longitude: roundedLon,
      radius,
      attractions: hiddenGems
    });

    return res.status(200).json({
      success: true,
      cached: false,
      count: hiddenGems.length,
      ...responseMetadata,
      data: hiddenGems
    });

  } catch (error) {
    console.error("Hidden Gems API Error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Unable to retrieve hidden gems from OpenStreetMap.",
      error: error.message
    });
  }
});

// =====================================================
// EXPORT ROUTER
// =====================================================

module.exports = router;
