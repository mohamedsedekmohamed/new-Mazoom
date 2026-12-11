"use client";

import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { eventsService } from "@/services/events.service";
import { parseApiError } from "@/utils/apiError";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";

/**
 * Timed reminder for private-invitation guests — shared by ConfirmCount.jsx and Details.jsx.
 * POST /admin/custom_events/remember_users_to_event (FormData: message, custom_event_id, date, time, users[])
 */
export const CustomReminderModal: React.FC<{
  eventId: string;
  userIds: Array<string | number>;
  isOpen: boolean;
  onClose: () => void;
  onSent?: () => void;
}> = ({ eventId, userIds, isOpen, onClose, onSent }) => {
  const [message, setMessage] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      eventsService.sendCustomEventReminder({
        custom_event_id: eventId,
        message,
        date,
        time,
        users: userIds,
      }),
    onSuccess: () => {
      toast.success(
        userIds.length > 1
          ? `تم إرسال التذكير لـ ${userIds.length} أشخاص بنجاح`
          : "تم إرسال التذكير بنجاح"
      );
      setMessage("");
      setDate("");
      setTime("");
      onSent?.();
      onClose();
    },
    onError: (err) => toast.error(parseApiError(err, "فشل إرسال التذكير").message),
  });

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="إرسال تذكير" maxWidthClass="max-w-md">
      <div className="space-y-4">
        <Textarea
          label="نص التذكير"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={4}
        />
        <div className="grid grid-cols-2 gap-3">
          <Input label="التاريخ" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <Input label="الوقت" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button
            isLoading={mutation.isPending}
            onClick={() => {
              if (!message.trim()) {
                toast.error("يرجى إدخال نص التذكير");
                return;
              }
              mutation.mutate();
            }}
          >
            إرسال ({userIds.length})
          </Button>
        </div>
      </div>
    </Modal>
  );
};
