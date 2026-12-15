"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Save } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { eventsService } from "@/services/events.service";
import type { EventItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { EventMapPicker } from "@/components/events/EventMapPicker";
import { SavingOverlay } from "@/components/ui/SavingOverlay";

interface EventLocationTabProps {
  event: EventItem;
  onUpdated: () => void;
}

const LocationFormInner: React.FC<{
  event: EventItem;
  initialLat: string;
  initialLng: string;
  onUpdated: () => void;
}> = ({ event, initialLat, initialLng, onUpdated }) => {
  const { role } = useAuth();
  const [coords, setCoords] = useState({ lat: initialLat, lng: initialLng });
  const [address, setAddress] = useState(event.address || "");

  const saveMutation = useMutation({
    mutationFn: () =>
      eventsService.saveEventLocation(event.id, {
        lat: coords.lat,
        long: coords.lng,
        address,
      }),
    onSuccess: () => {
      toast.success("تم تحديث موقع المناسبة بنجاح");
      onUpdated();
    },
    onError: (err) => {
      toast.error(parseApiError(err).message);
    },
  });

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 space-y-5">
      <Input
        label="عنوان القاعة / المكان"
        value={address}
        onChange={(e) => setAddress(e.target.value)}
      />

      <EventMapPicker value={coords} onChange={setCoords} />

      {role !== "scan_employee" && (
        <div className="flex justify-end">
          <SavingOverlay isOpen={saveMutation.isPending} />
          <Button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            leftIcon={<Save className="w-4 h-4" />}
          >
            تحديث الموقع
          </Button>
        </div>
      )}
    </div>
  );
};

export const EventLocationTab: React.FC<EventLocationTabProps> = ({
  event,
  onUpdated,
}) => {
  const locationQuery = useQuery({
    queryKey: ["event-location", event.id],
    queryFn: () => eventsService.getEventLocation(event.id),
  });

  if (locationQuery.isLoading) {
    return <LoadingSpinner text="جاري تحميل إحداثيات الموقع..." />;
  }

  const initialLat = locationQuery.data?.lat
    ? String(locationQuery.data.lat)
    : event.lat
    ? String(event.lat)
    : "29.3759";

  const initialLng = locationQuery.data?.long
    ? String(locationQuery.data.long)
    : event.long || event.lng
    ? String(event.long ?? event.lng)
    : "47.9774";

  return (
    <LocationFormInner
      key={`${event.id}-${initialLat}-${initialLng}`}
      event={event}
      initialLat={initialLat}
      initialLng={initialLng}
      onUpdated={onUpdated}
    />
  );
};
