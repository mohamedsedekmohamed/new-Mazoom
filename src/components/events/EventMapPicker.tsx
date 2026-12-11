"use client";

import React, { useCallback, useRef, useState } from "react";
import { Autocomplete, GoogleMap, Marker, useJsApiLoader } from "@react-google-maps/api";
import { LocateFixed, MapPin, Search } from "lucide-react";
import toast from "react-hot-toast";
import { ENV } from "@/constants/env";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export const GOOGLE_MAPS_LIBRARIES: Array<"places"> = ["places"];

interface Coordinates {
  lat: string;
  lng: string;
}

interface EventMapPickerProps {
  value: Coordinates;
  onChange: (coords: Coordinates) => void;
}

const DEFAULT_CENTER = { lat: 29.3759, lng: 47.9774 };

export const EventMapPicker: React.FC<EventMapPickerProps> = ({ value, onChange }) => {
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: ENV.GOOGLE_MAPS_API_KEY,
    libraries: GOOGLE_MAPS_LIBRARIES,
    language: "ar",
  });

  const [map, setMap] = useState<google.maps.Map | null>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);

  const parsedLat = Number(value.lat);
  const parsedLng = Number(value.lng);
  const hasValidCenter =
    value.lat.trim() !== "" &&
    value.lng.trim() !== "" &&
    !Number.isNaN(parsedLat) &&
    !Number.isNaN(parsedLng);

  const center = hasValidCenter ? { lat: parsedLat, lng: parsedLng } : DEFAULT_CENTER;

  const handleMapClick = useCallback(
    (e: google.maps.MapMouseEvent) => {
      if (!e.latLng) return;
      onChange({
        lat: String(e.latLng.lat()),
        lng: String(e.latLng.lng()),
      });
    },
    [onChange]
  );

  const handlePlaceChanged = () => {
    const place = autocompleteRef.current?.getPlace();
    const loc = place?.geometry?.location;
    if (!loc) return;
    const lat = loc.lat();
    const lng = loc.lng();
    onChange({ lat: String(lat), lng: String(lng) });
    map?.panTo({ lat, lng });
    map?.setZoom(15);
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
        onChange({ lat: String(lat), lng: String(lng) });
        map?.panTo({ lat, lng });
        map?.setZoom(15);
      },
      () => {
        toast.error("تعذر تحديد موقعك، تأكد من تفعيل صلاحية الموقع في المتصفح");
      }
    );
  };

  return (
    <div className="space-y-3 bg-slate-50 dark:bg-slate-900/40 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-white">
          <MapPin className="w-4 h-4 text-primary" />
          <span>موقع المناسبة على خريطة جوجل</span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleLocateMe}
          leftIcon={<LocateFixed className="w-3.5 h-3.5 text-primary" />}
        >
          موقعي الحالي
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
              placeholder="ابحث عن مكان أو عنوان في Google Places..."
              className="w-full pr-10 pl-4 py-2.5 rounded-xl text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 ring-primary"
            />
          </div>
        </Autocomplete>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label="خط العرض (Lat)"
          value={value.lat}
          onChange={(e) => onChange({ ...value, lat: e.target.value })}
          placeholder="29.3759"
        />
        <Input
          label="خط الطول (Lng)"
          value={value.lng}
          onChange={(e) => onChange({ ...value, lng: e.target.value })}
          placeholder="47.9774"
        />
      </div>

      <div className="h-64 w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
        {loadError ? (
          <div className="h-full flex items-center justify-center text-xs text-red-500 p-4 text-center">
            تعذر تحميل خرائط جوجل، يمكنك إدخال الإحداثيات يدوياً أعلاه.
          </div>
        ) : !isLoaded ? (
          <div className="h-full flex items-center justify-center text-xs text-slate-400">
            جاري تحميل الخريطة...
          </div>
        ) : (
          <GoogleMap
            mapContainerStyle={{ width: "100%", height: "100%" }}
            center={center}
            zoom={12}
            onLoad={(m) => setMap(m)}
            onUnmount={() => setMap(null)}
            onClick={handleMapClick}
          >
            {hasValidCenter && <Marker position={center} />}
          </GoogleMap>
        )}
      </div>
    </div>
  );
};
