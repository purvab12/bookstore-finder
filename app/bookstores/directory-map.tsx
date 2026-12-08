"use client";

import { useEffect, useRef, useState } from "react";
import type { FeatureGroup, Map as LeafletMap, Marker } from "leaflet";
import { pinSvg } from "@/app/components/bookshop-pin";
import type { CityId, CityShop } from "./directory-data";
import { categories, cities } from "./directory-data";

type MapState = { leaflet: typeof import("leaflet"); map: LeafletMap; layer: FeatureGroup };

export function tagsFor(shop: CityShop) {
  return Object.values(shop.tags).flat().flatMap(id => {
    const tag = Object.values(categories).flat().find(item => item.id === id);
    return tag ? [tag] : [];
  });
}

function popupFor(shop: CityShop) {
  const popup = document.createElement("div");
  popup.className = "store-popup";

  if (shop.sample) {
    const stamp = document.createElement("span");
    stamp.className = "sample-stamp";
    stamp.textContent = "SAMPLE LISTING";
    popup.append(stamp);
  }

  const title = document.createElement("p");
  title.className = "popup-title";
  title.textContent = shop.name;

  const address = document.createElement("div");
  address.textContent = shop.sample
    ? `${shop.neighborhood} · fictional demo location`
    : shop.address || shop.neighborhood;

  const tags = document.createElement("div");
  tags.className = "popup-tags";
  for (const tag of tagsFor(shop).slice(0, 4)) {
    const pill = document.createElement("span");
    pill.className = "popup-tag";
    pill.textContent = `${tag.emoji} ${tag.label}`;
    tags.append(pill);
  }

  const profile = document.createElement("a");
  profile.className = "primary-link popup-profile-link";
  profile.href = shop.href;
  profile.textContent = "View bookstore profile ";
  const arrow = document.createElement("span");
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";
  profile.append(arrow);
  popup.append(title, address, tags, profile);
  return popup;
}

export default function DirectoryMap({
  city, shops, focusRequest, onSelect, onUnavailable, sample,
}: {
  city: CityId;
  shops: CityShop[];
  focusRequest: { id: string } | null;
  onSelect: (id: string) => void;
  onUnavailable: () => void;
  sample: boolean;
}) {
  const element = useRef<HTMLDivElement>(null);
  const firstCity = useRef(city);
  const markers = useRef(new Map<string, Marker>());
  const [state, setState] = useState<MapState | null>(null);

  useEffect(() => {
    let disposed = false;
    let map: LeafletMap | undefined;
    const target = element.current;
    if (!target) return;

    import("leaflet").then(leaflet => {
      if (disposed) return;
      const initial = cities[firstCity.current];
      map = leaflet.map(target, { scrollWheelZoom: false }).setView([...initial.center], initial.zoom);
      leaflet.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      setState({ leaflet, map, layer: leaflet.featureGroup().addTo(map) });
    }).catch(() => {
      map?.remove();
      map = undefined;
      if (!disposed) onUnavailable();
    });

    return () => {
      disposed = true;
      map?.remove();
    };
  }, [onUnavailable]);

  useEffect(() => {
    if (!state) return;
    const { leaflet, map, layer } = state;
    markers.current.clear();
    layer.clearLayers();
    const icon = leaflet.divIcon({
      className: "bookshop-pin",
      iconSize: [42, 48],
      iconAnchor: [21, 45],
      popupAnchor: [0, -42],
      html: pinSvg,
    });

    for (const shop of shops) {
      const [lat, lng] = shop.location;
      if (lat === null || lng === null) continue;
      const marker = leaflet.marker([lat, lng], { icon, title: shop.name, alt: shop.name });
      marker.bindPopup(popupFor(shop));
      marker.on("popupopen", () => {
        for (const other of markers.current.values()) {
          other.getElement()?.classList.toggle("bookshop-pin-selected", other === marker);
          other.setZIndexOffset(other === marker ? 1000 : 0);
        }
        onSelect(shop.id);
      });
      marker.addTo(layer);
      marker.getElement()?.setAttribute("aria-label", shop.name);
      markers.current.set(shop.id, marker);
    }

    map.invalidateSize();
    if (markers.current.size > 1) {
      map.fitBounds(layer.getBounds().pad(0.18), { maxZoom: 14 });
    } else if (markers.current.size === 1) {
      const marker = markers.current.values().next().value;
      if (marker) map.setView(marker.getLatLng(), 15);
    } else {
      map.setView([...cities[city].center], cities[city].zoom);
    }
  }, [state, city, shops, onSelect]);

  useEffect(() => {
    if (!state || !focusRequest) return;
    const marker = markers.current.get(focusRequest.id);
    if (marker) {
      state.map.setView(marker.getLatLng(), 16);
      marker.openPopup();
    }
  }, [state, focusRequest]);

  return <div id="map" ref={element} role="region" aria-label={sample ? "Map of sample bookstores" : "Map of bookstores"} />;
}
