"use client";

import React, { useId, useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";

/**
 * The two guest reminders, shared by the send tab and the report pages so both show the same form.
 *  - "تذكير"           → POST /admin/remember-users-to-event (message + date + time, old/new design)
 *  - "التذكير بالصورة" → POST /admin/events/send-reminders   (date-time only)
 */

/** "2026-12-17T15:30" (datetime-local) → "2026-12-17 15:30:00" */
export const toApiDateTime = (v: string) => `${v.replace("T", " ")}${v.length === 16 ? ":00" : ""}`;

export interface DateReminderValues {
  message: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:mm */
  time: string;
}

/** "تذكير": the legacy KwSend "تفاصيل التذكير" form (message, date, time — all required, as the legacy page checked) */
export const DateReminderForm: React.FC<{
  count: number;
  isPending: boolean;
  onSubmit: (values: DateReminderValues) => void;
}> = ({ count, isPending, onSubmit }) => {
  const [message, setMessage] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  // The field components link a label to its field only through an id
  const uid = useId();

  return (
    <div className="space-y-4">
      <Textarea id={`${uid}-message`} label="نص الرسالة" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <Input id={`${uid}-date`} label="التاريخ" type="date" dir="ltr" value={date} onChange={(e) => setDate(e.target.value)} />
        <Input id={`${uid}-time`} label="الوقت" type="time" dir="ltr" value={time} onChange={(e) => setTime(e.target.value)} />
      </div>
      <div className="flex justify-end">
        <Button
          isLoading={isPending}
          onClick={() => {
            if (!message.trim() || !date || !time) {
              toast.error("اكتب نص التذكير واختر التاريخ والوقت");
              return;
            }
            onSubmit({ message: message.trim(), date, time });
          }}
        >
          إرسال ({count})
        </Button>
      </div>
    </div>
  );
};

/** "التذكير بالصورة": one date-time for all the given guests */
export const ImageReminderForm: React.FC<{
  count: number;
  isPending: boolean;
  onCancel: () => void;
  /** reminder_at as the API wants it: "YYYY-MM-DD HH:mm:ss" */
  onSubmit: (reminderAt: string) => void;
}> = ({ count, isPending, onCancel, onSubmit }) => {
  const [at, setAt] = useState("");
  const uid = useId();

  return (
    <div className="space-y-4">
      <Input id={`${uid}-at`} label="موعد التذكير" type="datetime-local" dir="ltr" value={at} onChange={(e) => setAt(e.target.value)} />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          إلغاء
        </Button>
        <Button
          isLoading={isPending}
          onClick={() => {
            if (!at) {
              toast.error("اختر موعد التذكير");
              return;
            }
            onSubmit(toApiDateTime(at));
          }}
        >
          {count > 1 ? `تأكيد (${count})` : "تأكيد"}
        </Button>
      </div>
    </div>
  );
};
