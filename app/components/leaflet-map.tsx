"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import { pinSvg } from "./bookshop-pin";

export type MapPoint = { id: string; name: string; lat: number; lng: number; href?: string };


export default function BookMap({ points, picker, onPick, focusRequest }: {
  points: MapPoint[];
  picker?: boolean;
  focusRequest?: { id: string } | null;
  onPick?: (lat: number, lng: number) => void;
}) {
  const element = useRef<HTMLDivElement>(null);
  const callback = useRef(onPick);
  const focus = useRef<((id: string) => void) | null>(null);
  const requested = useRef(focusRequest);
  useEffect(() => {
    requested.current = focusRequest;
    if (focusRequest) focus.current?.(focusRequest.id);
  }, [focusRequest]);
  const [status, setStatus] = useState("");
  useEffect(() => { callback.current = onPick; }, [onPick]);

  useEffect(() => {
    const target = element.current;
    if (!target || (!points.length && !picker)) return;
    let map: LeafletMap | undefined;
    let stopped = false;
    setStatus("");
    import("leaflet").then((L) => {
      if (stopped) return;
      const view = L.map(target, { scrollWheelZoom: false });
      map = view;
      if (points.length > 1) view.fitBounds(L.latLngBounds(points.map(({ lat, lng }) => L.latLng(lat, lng))), {
        padding: [30, 30], maxZoom: 15,
      });
      else if (points.length) view.setView([points[0].lat, points[0].lng], 15);
      else view.setView([15, 0], 2);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).on("tileerror", () => {
        if (!stopped) setStatus("Some map tiles didn’t load. The bookstore details are still available.");
      }).addTo(view);
      const pin = L.divIcon({
        className: "bookshop-pin", iconSize: [42, 48], iconAnchor: [21, 45], popupAnchor: [0, -42],
        html: pinSvg,
      });
      const markers = new Map<string, Marker>();
      for (const point of points) {
        const marker = L.marker([point.lat, point.lng], {
          icon: pin, title: point.name, alt: point.name, draggable: picker,
        }).addTo(view);
        markers.set(point.id, marker);
        if (picker) {
          marker.on("dragend", () => {
            const { lat, lng } = marker.getLatLng();
            callback.current?.(lat, lng);
          });
        } else {
          const label = document.createElement(point.href ? "a" : "strong");
          label.textContent = point.name;
          if (point.href && label instanceof HTMLAnchorElement) label.href = point.href;
          marker.bindPopup(label);
          marker.on("popupopen", () => markers.forEach((item) => {
            item.getElement()?.classList.toggle("bookshop-pin-selected", item === marker);
            item.setZIndexOffset(item === marker ? 1000 : 0);
          }));
        }
      }
      if (!picker) {
        focus.current = (id) => {
          const marker = markers.get(id);
          if (!marker) return;
          view.setView(marker.getLatLng(), 16);
          marker.openPopup();
        };
        if (requested.current) focus.current(requested.current.id);
      }
      if (picker) view.on("click", ({ latlng }) => callback.current?.(latlng.lat, latlng.lng));
    }).catch(() => {
      map?.remove();
      map = undefined;
      if (!stopped) setStatus("The map didn’t load. You can still use the text fields and bookstore details.");
    });
    return () => { stopped = true; focus.current = null; map?.remove(); };
  }, [points, picker]);

  if (!points.length && !picker) return null;
  return <div className="bl-map-wrap">
    <div ref={element} className="bl-map" aria-label={picker ? "Pick a bookstore location" : "Bookstore map"} />
    {status && <p role="status">{status}</p>}
  </div>;
}
