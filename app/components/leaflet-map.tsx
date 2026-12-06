"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";

export type MapPoint = { id: string; name: string; lat: number; lng: number; href?: string };
const pinSvg = `<svg viewBox="0 0 42 48" width="42" height="48" aria-hidden="true" focusable="false">
  <path class="bookshop-pin-back" d="M21 45C18 41 3 30 3 21a18 18 0 0 1 36 0c0 9-15 20-18 24Z" stroke-width="2.5" stroke-linejoin="round"/>
  <rect x="10" y="17" width="22" height="15" rx="2" fill="#fff9ee"/>
  <path d="M11 12h20l3 7c0 2-2 3-4 2-2 1-4 1-6 0-2 1-4 1-6 0-2 1-4 1-6 0-2 1-4 0-4-2Z" fill="#ff654d" stroke="#29233d" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="m16 13-1 5m6-5v5m5-5 1 5" stroke="#fff9ee" stroke-width="2" stroke-linecap="round"/>
  <path d="M21 25c-2-1.5-4-1.5-6-1v5c2-.5 4-.5 6 1 2-1.5 4-1.5 6-1v-5c-2.5-.5-4.5-.5-6 1Zm0 0v5" fill="none" stroke="#3e328f" stroke-width="1.2" stroke-linejoin="round"/>
</svg>`;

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
