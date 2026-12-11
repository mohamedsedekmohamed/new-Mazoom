"use client";

import React, { useCallback, useRef, useState } from "react";
import {
  Autocomplete,
  GoogleMap,
  Marker,
  Polygon,
  useJsApiLoader,
} from "@react-google-maps/api";
import { LocateFixed, MapPin, Search, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { ENV } from "@/constants/env";
import { GOOGLE_MAPS_LIBRARIES } from "@/components/events/EventMapPicker";
import { Button } from "@/components/ui/Button";

export interface GeoPoint {
  lat: number;
  lng: number;
}

interface EventMultiMapPickerProps {
  value: GeoPoint[];
  onChange: (points: GeoPoint[]) => void;
  maxPoints?: number;
}

const DEFAULT_CENTER = { lat: 29.3759, lng: 47.9774 };

export const EventMultiMapPicker: React.FC<EventMultiMapPickerProps> = ({
  value,
  onChange,
  maxPoints = 6,
}) => {
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: ENV.GOOGLE_MAPS_API_KEY,
    libraries: GOOGLE_MAPS_LIBRARIES,
    language: "ar",
  });

  const [map, setMap] = useState<google.maps.Map | null>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);

  const handleMapClick = useCallback(
    (e: google.maps.MapMouseEvent) => {
      if (!e.latLng) return;
      if (value.length >= maxPoints) {
        toast.error(`الحد الأقصى ${maxPoints} نقاط`);
        return;
      }
      onChange([...value, { lat: e.latLng.lat(), lng: e.latLng.lng() }]);
    },
    [value, maxPoints, onChange]
  );

  const handlePlaceChanged = () => {
    const place = autocompleteRef.current?.getPlace();
    const loc = place?.geometry?.location;
    if (!loc) return;
    const lat = loc.lat();
    const lng = loc.lng();
    map?.panTo({ lat, lng });
    map?.setZoom(15);
    if (value.length < maxPoints) {
      onChange([...value, { lat, lng }]);
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      toast.error("المتصفح لا يدعم تحديد الموقع");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        map?.panTo({ lat, lng });
        map?.setZoom(15);
        if (value.length < maxPoints) {
          onChange([...value, { lat, lng }]);
        }
      },
      () => {
        toast.error("تعذر تحديد موقعك الحالي");
      }
    );
  };

  const removePoint = (index: number) => {
    onChange(value.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-3 bg-slate-50 dark:bg-slate-900/40 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-white">
          <MapPin className="w-4 h-4 text-primary" />
          <span>تحديد نطاق الحضور على الخريطة (3 إلى {maxPoints} نقاط)</span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleLocateMe}
          leftIcon={<LocateFixed className="w-3.5 h-3.5 text-primary" />}
        >
          إضافة موقعي الحالي
        </Button>
      </div>

      {isLoaded && !loadError && (
        <Autocomplete
          onLoad={(ac) => {
            autocompleteRef.current = ac;
          }}
          onPlaceChanged={handlePlaceChanged}
        >
          <div className="relative">
            <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="ابحث عن موقع على خريطة جوجل..."
              className="w-full pr-10 pl-4 py-2.5 rounded-xl text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 ring-primary"
            />
          </div>
        </Autocomplete>
      )}

      <div className="h-80 w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
        {loadError ? (
          <div className="h-full flex items-center justify-center text-xs text-red-500 p-4 text-center">
            تعذر تحميل خرائط جوجل.
          </div>
        ) : !isLoaded ? (
          <div className="h-full flex items-center justify-center text-xs text-slate-400">
            جاري تحميل الخريطة...
          </div>
        ) : (
          <GoogleMap
            mapContainerStyle={{ width: "100%", height: "100%" }}
            center={value[0] ?? DEFAULT_CENTER}
            zoom={13}
            onLoad={(m) => setMap(m)}
            onUnmount={() => setMap(null)}
            onClick={handleMapClick}
          >
            {value.map((pt, idx) => (
              <Marker key={`${pt.lat}-${pt.lng}-${idx}`} position={pt} label={String(idx + 1)} />
            ))}
            {value.length >= 3 && (
              <Polygon
                paths={value}
                options={{
                  fillColor: "#3b82f6",
                  fillOpacity: 0.25,
                  strokeColor: "#2563eb",
                  strokeWeight: 2,
                }}
              />
            )}
          </GoogleMap>
        )}
      </div>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((pt, idx) => (
            <div
              key={idx}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            >
              <span>
                #{idx + 1}: {pt.lat.toFixed(5)}, {pt.lng.toFixed(5)}
              </span>
              <button
                type="button"
                onClick={() => removePoint(idx)}
                className="text-red-500 hover:text-red-600 cursor-pointer"
                title="حذف النقطة"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
