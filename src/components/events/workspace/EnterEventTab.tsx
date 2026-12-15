"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Check, Plus, Save, Search, Trash2, UserCheck } from "lucide-react";
import { eventsService } from "@/services/events.service";
import type { EventFamilyMember } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import { SavingOverlay } from "@/components/ui/SavingOverlay";

export const EnterEventTab: React.FC<{ eventId: string; isCustom?: boolean }> = ({
  eventId,
  isCustom = false,
}) => {
  const queryClient = useQueryClient();
  const [searchName, setSearchName] = useState("");
  const [searchMobile, setSearchMobile] = useState("");
  const [searchResultModal, setSearchResultModal] = useState<EventFamilyMember[] | null>(null);
  const [searching, setSearching] = useState(false);

  const [edits, setEdits] = useState<Record<number, { name: string; mobile: string }>>({});
  const [newMembers, setNewMembers] = useState<Array<{ name: string; mobile: string }>>([
    { name: "", mobile: "" },
  ]);
  const [deleteTarget, setDeleteTarget] = useState<EventFamilyMember | null>(null);

  const familyQuery = useQuery({
    queryKey: ["event-family", eventId, isCustom],
    queryFn: () => eventsService.getEventFamily(eventId, isCustom),
  });

  const handleSearch = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!searchName.trim() && !searchMobile.trim()) {
      toast.error("أدخل الاسم أو رقم الموبايل للبحث");
      return;
    }
    try {
      setSearching(true);
      const found = await eventsService.searchEventFamily(
        eventId,
        { name: searchName.trim(), mobile: searchMobile.trim() },
        isCustom
      );
      setSearchResultModal(found);
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setSearching(false);
    }
  };

  const addMutation = useMutation({
    mutationFn: () => {
      const valid = newMembers.filter((m) => m.name.trim() && m.mobile.trim());
      if (valid.length === 0) throw new Error("أدخل الاسم ورقم الجوال لكل عضو");
      return eventsService.saveEventFamily(eventId, valid, isCustom);
    },
    onSuccess: () => {
      toast.success("تم حفظ الأعضاء بنجاح");
      setNewMembers([{ name: "", mobile: "" }]);
      void queryClient.invalidateQueries({ queryKey: ["event-family", eventId, isCustom] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, name, mobile }: { id: number; name: string; mobile: string }) =>
      eventsService.updateEventFamily(id, name, mobile, isCustom),
    onSuccess: () => {
      toast.success("تم التحديث بنجاح");
      void queryClient.invalidateQueries({ queryKey: ["event-family", eventId, isCustom] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const checkInMutation = useMutation({
    mutationFn: (id: number) => eventsService.openEventFamily(id, isCustom),
    onSuccess: () => {
      toast.success("تم تسجيل الدخول بنجاح");
      void queryClient.invalidateQueries({ queryKey: ["event-family", eventId, isCustom] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => eventsService.destroyEventFamily(id, isCustom),
    onSuccess: () => {
      toast.success("تم حذف العضو بنجاح");
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["event-family", eventId, isCustom] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  if (familyQuery.isLoading) return <LoadingSpinner text="جاري تحميل قائمة المسموح لهم..." />;
  if (familyQuery.isError) {
    return <ErrorFallback error={familyQuery.error} onRetry={() => void familyQuery.refetch()} />;
  }

  const members = familyQuery.data ?? [];

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <form
        onSubmit={handleSearch}
        className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 space-y-4"
      >
        <h2 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
          <UserCheck className="w-5 h-5 text-primary" />
          <span>البحث في المسموح لهم بالدخول</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <Input
            label="الاسم"
            value={searchName}
            onChange={(e) => setSearchName(e.target.value)}
            placeholder="بحث بالاسم..."
          />
          <Input
            label="رقم الجوال"
            value={searchMobile}
            onChange={(e) => setSearchMobile(e.target.value)}
            placeholder="بحث بالموبايل..."
          />
          <Button type="submit" isLoading={searching} leftIcon={<Search className="w-4 h-4" />}>
            بحث
          </Button>
        </div>
      </form>

      {/* Existing Members List */}
      <div className="space-y-3">
        {members.map((member) => {
          const edited = edits[member.id] ?? { name: member.name, mobile: member.mobile };
          const checkedIn = member.scan_qr === "yes";
          return (
            <div
              key={member.id}
              className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-4 flex flex-col lg:flex-row lg:items-end gap-4"
            >
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="الاسم"
                  value={edited.name}
                  onChange={(e) =>
                    setEdits((p) => ({
                      ...p,
                      [member.id]: { ...edited, name: e.target.value },
                    }))
                  }
                />
                <Input
                  label="رقم الجوال"
                  value={edited.mobile}
                  onChange={(e) =>
                    setEdits((p) => ({
                      ...p,
                      [member.id]: { ...edited, mobile: e.target.value },
                    }))
                  }
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  isLoading={updateMutation.isPending}
                  onClick={() =>
                    updateMutation.mutate({
                      id: member.id,
                      name: edited.name,
                      mobile: edited.mobile,
                    })
                  }
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  تحديث
                </Button>
                <Button
                  size="sm"
                  variant={checkedIn ? "ghost" : "primary"}
                  disabled={checkedIn || checkInMutation.isPending}
                  onClick={() => checkInMutation.mutate(member.id)}
                  leftIcon={<Check className="w-4 h-4" />}
                >
                  {checkedIn ? "تم الدخول ✅" : "تسجيل دخول"}
                </Button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(member)}
                  className="p-2 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-500 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
                  title="حذف"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Multiple Family Members */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 space-y-4">
        <h3 className="text-base font-bold text-slate-800 dark:text-white">
          إضافة أعضاء جدد مسموح لهم بالدخول
        </h3>
        {newMembers.map((m, idx) => (
          <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <Input
              label={`الاسم (${idx + 1})`}
              value={m.name}
              onChange={(e) => {
                const copy = [...newMembers];
                copy[idx] = { ...m, name: e.target.value };
                setNewMembers(copy);
              }}
            />
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Input
                  label="رقم الجوال"
                  value={m.mobile}
                  onChange={(e) => {
                    const copy = [...newMembers];
                    copy[idx] = { ...m, mobile: e.target.value };
                    setNewMembers(copy);
                  }}
                />
              </div>
              {newMembers.length > 1 && (
                <button
                  type="button"
                  onClick={() => setNewMembers((p) => p.filter((_, i) => i !== idx))}
                  className="p-2.5 rounded-xl bg-red-50 text-red-500 hover:bg-red-500 hover:text-white cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}

        <div className="flex flex-wrap justify-between gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setNewMembers((p) => [...p, { name: "", mobile: "" }])}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            إضافة صف آخر
          </Button>
          <SavingOverlay isOpen={addMutation.isPending} />
          <Button
            disabled={addMutation.isPending}
            onClick={() => addMutation.mutate()}
            leftIcon={<Save className="w-4 h-4" />}
          >
            حفظ الكل
          </Button>
        </div>
      </div>

      <Modal
        isOpen={searchResultModal !== null}
        onClose={() => setSearchResultModal(null)}
        title="نتائج البحث"
        maxWidthClass="max-w-lg"
      >
        {searchResultModal && searchResultModal.length > 0 ? (
          <div className="space-y-3">
            {searchResultModal.map((u, idx) => (
              <div
                key={u.id ?? idx}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50"
              >
                <div>
                  <p className="font-bold">{u.name}</p>
                  <p className="text-xs text-slate-400">{u.mobile}</p>
                </div>
                <Badge variant={u.scan_qr === "yes" ? "success" : "warning"}>
                  {u.scan_qr === "yes" ? "تم الدخول" : "لم يدخل بعد"}
                </Badge>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400 text-center py-6">
            لم يتم العثور على هذا المستخدم
          </p>
        )}
      </Modal>

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        itemName={deleteTarget?.name}
        isDeleting={deleteMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
};
