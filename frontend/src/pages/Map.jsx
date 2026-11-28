
import { useLocation } from "react-router-dom";
import AttractionsMap from "../components/AttractionsMap";

function Map() {
  const { state } = useLocation();

  // Use the destination selected from Explore.
  // If someone opens the Map page directly, show Mysuru.
  const name = state?.name || "Mysuru";
  const latitude = state?.latitude ?? 12.2958;
  const longitude = state?.longitude ?? 76.6394;

  return (
    <section className="attractions-section" id="map">
      <div className="section-heading">
        <p className="eyebrow">DISCOVER PLACES AROUND YOU</p>

        <h2>Nearby Attractions</h2>

        <p>
          Explore interesting places and attractions around{" "}
          <strong>{name}</strong>.
        </p>
      </div>

      <div className="map-container">
        <AttractionsMap
          latitude={latitude}
          longitude={longitude}
          radius={5000}
        />
      </div>
    </section>
  );
}

export default Map;
