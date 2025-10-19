import React, { useEffect, useState } from "react";
import L from "leaflet";
import { apiService } from "../services/api";
import { cldImgMedium } from "@/lib/cloudinary";

export default function MapPage() {
  const [beaches, setBeaches] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const response = await apiService.getBeachesWithLatest();
        console.log('API Response:', response); // Debug
        const data = response.data || []; // התגובה היא { ok: true, data: [...] }
        
        const list = data.map(b => ({
          name: b.name,
          city: b.region, // אם יש city נפרד – השתמש בו
          lat:  b.location?.coordinates?.[1],
          lon:  b.location?.coordinates?.[0],
          image: b.image?.publicId ? cldImgMedium(b.image.publicId) : (b.image?.url || null),
          slug:  b.slug || b.name?.toLowerCase().replace(/\s+/g,"-"),
        })).filter(b => Number.isFinite(b.lat) && Number.isFinite(b.lon));
        
        setBeaches(list);
      } catch (error) {
        console.error('Failed to load beaches:', error);
      }
    })();
  }, []);

  useEffect(() => {
    if (!beaches.length) return;

    const map = L.map("map").setView([32.1, 34.8], 9);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, 
      attribution: "&copy; OpenStreetMap"
    }).addTo(map);

    const group = L.featureGroup().addTo(map);

    beaches.forEach(b => {
      const marker = L.marker([b.lat, b.lon]).addTo(group);
      const gmaps = `https://www.google.com/maps?q=${encodeURIComponent(b.lat+","+b.lon)}`;
      const waze  = `https://waze.com/ul?ll=${b.lat},${b.lon}&navigate=yes`;
      const img   = b.image || '/placeholder.svg';

      marker.bindPopup(`
        <div style="width:320px;max-width:80vw">
          <img src="${img}" style="width:100%;height:180px;object-fit:cover;border-radius:12px;margin-bottom:8px" onerror="this.src='https://via.placeholder.com/600x340?text=No+image'"/>
          <h3 style="margin:0 0 2px;font-size:16px;font-weight:700">${b.name}</h3>
          <p style="margin:0 0 8px;color:#666;font-size:12px">${b.city ?? ""}</p>
          <a href="${gmaps}" target="_blank" rel="noopener" style="font-size:12px">פתח ב-Google Maps</a> ·
          <a href="${waze}"  target="_blank" rel="noopener" style="font-size:12px">פתח ב-Waze</a>
        </div>
      `);
    });

    if (beaches.length) {
      try { 
        map.fitBounds(group.getBounds().pad(0.15), { maxZoom: 13 }); 
      } catch { 
        map.setView([beaches[0].lat, beaches[0].lon], 12); 
      }
    }

    return () => map.remove();
  }, [beaches]);


  return <div id="map" style={{ height: "100vh" }} />;
}
