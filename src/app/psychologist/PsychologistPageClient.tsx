"use client";

import React, { useState, useEffect, useRef } from "react";
import { StarBackground } from "@/components/StarBackground";
import { EarIcon } from "@/components/EarIcon";
import { MessageBubble } from "@/components/MessageBubble";
import { MessageComposer } from "@/components/MessageComposer";
import { Stethoscope, User, ShieldCheck, ArrowRightLeft, AlertTriangle, XCircle, Clock } from "lucide-react";
import { AvailabilityStatus } from "@/types";
import { useHumanChatRealtime } from "@/lib/realtime/useHumanChatRealtime";

interface AssignedChat {
  id: string;
  status: string;
  user: {
    id: string;
    anonymousId: string;
  };
  request?: {
    category: string;
    priority: string;
    reason: string;
  };
}

interface Message {
  id: string;
  senderType: "USER" | "PROFESSIONAL" | "SYSTEM";
  senderName?: string;
  content: string;
  createdAt: string;
  contactWarning?: string;
}

export default function PsychologistDashboardPage() {
  const [proProfile, setProProfile] = useState<any>(null);
  const [availability, setAvailability] = useState<AvailabilityStatus>("OFFLINE");
  const [activeChats, setActiveChats] = useState<AssignedChat[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingAvailability, setIsSavingAvailability] = useState(false);
  const [availabilityMessage, setAvailabilityMessage] = useState("");
  const [professionalDetails, setProfessionalDetails] = useState({
    displayName: "",
    education: "",
    qualification: "",
    specializations: "",
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadDashboard = async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      const res = await fetch("/api/professional/status");
      if (res.ok) {
        const data = await res.json();
        setProProfile(data.professional);
        setAvailability(data.professional?.availability || "OFFLINE");
        if (data.professional) {
          setProfessionalDetails({
            displayName: data.professional.displayName || "",
            education: data.professional.education || "",
            qualification: data.professional.qualification || "",
            specializations: data.professional.specializations || "",
          });
        }
      }

      const chatsRes = await fetch("/api/human/chats");
      if (chatsRes.ok) {
        const chatsData = await chatsRes.json();
        setActiveChats(chatsData.chats || []);
        if (chatsData.chats?.length > 0 && !selectedChatId) {
          setSelectedChatId(chatsData.chats[0].id);
        }
      }
    } catch (err) {
      console.error("Error loading psychologist dashboard:", err);
    } finally {
      if (showLoading) setIsLoading(false);
    }
  };

  const loadMessages = async (chatId: string) => {
    try {
      const res = await fetch(`/api/human/chats/${chatId}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const formatted = (data.chat?.messages || []).map((m: any) => ({
          id: m.id,
          senderType: m.senderRole === "USER" ? "USER" : (m.senderRole as any),
          senderName: m.sender?.profile?.displayName || "Пользователь",
          content: m.content,
          createdAt: m.createdAt,
        }));
        setMessages(formatted);
        setTimeout(scrollToBottom, 50);
      }
    } catch (err) {
      console.error("Error loading messages:", err);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    if (selectedChatId) {
      loadMessages(selectedChatId);
    }
  }, [selectedChatId]);

  useHumanChatRealtime({
    onNewMessage: (chatId) => {
      if (chatId === selectedChatId) loadMessages(chatId);
    },
    onAssignmentChange: () => loadDashboard(false),
    onPollMessages: () => {
      if (selectedChatId) loadMessages(selectedChatId);
    },
  });

  const handleStatusChange = async (status: AvailabilityStatus) => {
    const previousStatus = availability;
    setIsSavingAvailability(true);
    setAvailabilityMessage("");
    try {
      const res = await fetch("/api/professional/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ availability: status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Статус не удалось сохранить.");

      setAvailability(data.professional.availability);
      setProProfile(data.professional);
      setAvailabilityMessage("Статус сохранён и будет виден направляющему.");
    } catch (err) {
      console.error("Error updating pro status:", err);
      setAvailability(previousStatus);
      setAvailabilityMessage(err instanceof Error ? err.message : "Не удалось сохранить статус. Попробуйте ещё раз.");
    } finally {
      setIsSavingAvailability(false);
    }
  };

  const handleProfileSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSavingProfile(true);
    setProfileMessage("");
    try {
      const res = await fetch("/api/professional/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(professionalDetails),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Не удалось отправить профиль на проверку.");
      setProProfile(data.profile);
      setProfileMessage(data.message || "Профиль отправлен на проверку администратору.");
    } catch (err) {
      setProfileMessage(err instanceof Error ? err.message : "Не удалось сохранить профиль.");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!selectedChatId) return;

    const optimisticMsg: Message = {
      id: `temp-${Date.now()}`,
      senderType: "PROFESSIONAL",
      content: text,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticMsg]);
    setTimeout(scrollToBottom, 50);

    try {
      const res = await fetch(`/api/human/chats/${selectedChatId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== optimisticMsg.id),
          {
            id: data.message.id,
            senderType: "PROFESSIONAL",
            content: data.message.content,
            createdAt: data.message.createdAt,
            contactWarning: data.contactWarning,
          },
        ]);
      }
    } catch (err) {
      console.error("Error sending message:", err);
    } finally {
      setTimeout(scrollToBottom, 100);
    }
  };

  const selectedChat = activeChats.find((c) => c.id === selectedChatId);

  return (
    <main className="relative flex min-h-dvh w-full flex-col bg-[#091024] text-blue-100 font-sans lg:h-dvh lg:min-h-0 lg:overflow-hidden">
      <StarBackground />

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col gap-3 p-2 sm:p-3 lg:min-h-0 lg:overflow-hidden lg:p-6">
        {/* Top Control Bar */}
        <header className="flex flex-col gap-3 rounded-2xl border border-purple-400/20 bg-[#101c38]/85 p-3 shadow-xl backdrop-blur-xl sm:rounded-3xl sm:p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
            <a href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <EarIcon size={26} glow />
              <span className="font-bold tracking-wider text-white">СИНО</span>
            </a>
            <span className="flex max-w-full items-center gap-1.5 rounded-full border border-purple-400/30 bg-purple-500/20 px-2.5 py-1 text-[11px] font-semibold leading-tight text-purple-300 sm:text-xs">
              <Stethoscope className="w-3.5 h-3.5" />
              <span className="min-w-0">Кабинет верифицированного психолога</span>
            </span>
          </div>

          {/* Availability Status */}
          <div className="flex min-w-0 flex-col gap-2 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 lg:justify-end">
            <div className="grid w-full grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-white/5 p-1 sm:w-auto sm:flex sm:items-center">
              <span className="col-span-3 px-2 pb-0.5 text-[11px] text-purple-200/70 sm:col-span-1 sm:pb-0">Статус:</span>
              <button
                onClick={() => handleStatusChange("AVAILABLE")}
                disabled={isSavingAvailability || !proProfile}
                className={`min-h-9 rounded-xl px-1.5 py-1 text-[11px] leading-tight transition-all sm:px-3 sm:text-xs ${
                  availability === "AVAILABLE"
                    ? "bg-purple-600 text-white font-semibold shadow-md"
                    : "text-purple-200/70 hover:text-white"
                }`}
              >
                Свободен
              </button>
              <button
                onClick={() => handleStatusChange("BUSY")}
                disabled={isSavingAvailability || !proProfile}
                className={`min-h-9 rounded-xl px-1.5 py-1 text-[11px] leading-tight transition-all sm:px-3 sm:text-xs ${
                  availability === "BUSY"
                    ? "bg-amber-600 text-white font-semibold"
                    : "text-purple-200/70 hover:text-white"
                }`}
              >
                Занят(а)
              </button>
              <button
                onClick={() => handleStatusChange("OFFLINE")}
                disabled={isSavingAvailability || !proProfile}
                className={`min-h-9 rounded-xl px-1.5 py-1 text-[11px] leading-tight transition-all sm:px-3 sm:text-xs ${
                  availability === "OFFLINE"
                    ? "bg-white/20 text-white font-semibold"
                    : "text-purple-200/70 hover:text-white"
                }`}
              >
                Не на смене
              </button>
            </div>
            {availabilityMessage && (
              <span role="status" className={`sm:max-w-48 ${availabilityMessage.includes("сохранён") ? "text-emerald-300" : "text-amber-200"}`}>
                {availabilityMessage}
              </span>
            )}
            <a
              href="/"
              className="self-start rounded-xl bg-white/5 px-3 py-2 text-blue-200 transition-colors hover:bg-white/10 sm:self-auto"
            >
              ← Главная
            </a>
          </div>
        </header>

        {proProfile?.verificationStatus === "PENDING" && (
          <form onSubmit={handleProfileSubmit} className="space-y-3 rounded-2xl border border-amber-300/20 bg-[#101c38]/85 p-3 sm:p-4">
            <div>
              <h2 className="text-sm font-semibold text-white">Заполните профиль для проверки</h2>
              <p className="mt-1 text-[11px] text-amber-100/70">Пока профиль не одобрен, направляющий видит статус, но не может назначить вас на обращение.</p>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
              <input required value={professionalDetails.displayName} onChange={(e) => setProfessionalDetails({ ...professionalDetails, displayName: e.target.value })} placeholder="Имя для кабинета" className="rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs text-white placeholder-blue-200/40" />
              <input required value={professionalDetails.education} onChange={(e) => setProfessionalDetails({ ...professionalDetails, education: e.target.value })} placeholder="Образование" className="rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs text-white placeholder-blue-200/40" />
              <input required value={professionalDetails.qualification} onChange={(e) => setProfessionalDetails({ ...professionalDetails, qualification: e.target.value })} placeholder="Квалификация" className="rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs text-white placeholder-blue-200/40" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input value={professionalDetails.specializations} onChange={(e) => setProfessionalDetails({ ...professionalDetails, specializations: e.target.value })} placeholder="Специализации (необязательно)" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder-blue-200/40 sm:min-w-56" />
              <button type="submit" disabled={isSavingProfile} className="w-full rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-500 disabled:opacity-50 sm:w-auto">
                {isSavingProfile ? "Сохраняю…" : "Отправить на проверку"}
              </button>
            </div>
            {profileMessage && <p role="status" className="text-xs text-amber-100">{profileMessage}</p>}
          </form>
        )}

        {/* Workspace */}
        <div className="grid flex-1 grid-cols-1 gap-3 lg:min-h-0 lg:grid-cols-3 lg:gap-4 lg:overflow-hidden">
          {/* Active Client Chats List */}
          <section className="flex min-h-[130px] max-h-[27dvh] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#101c38]/70 p-3 shadow-xl backdrop-blur-xl sm:max-h-[30dvh] sm:p-4 lg:min-h-0 lg:max-h-none lg:rounded-3xl">
            <h3 className="mb-2 flex items-center justify-between gap-2 text-sm font-bold text-white lg:mb-3">
              <span>Пациенты / Обращения</span>
              <span className="text-xs text-purple-300/70 font-normal">{activeChats.length} акт.</span>
            </h3>

            {activeChats.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center space-y-2 p-2 text-center text-xs text-blue-200/70 lg:p-4">
                <Clock className="w-8 h-8 opacity-40 mb-1" />
                <p>Нет назначенных консультаций.</p>
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 gap-2 overflow-x-auto overflow-y-hidden pb-1 lg:flex-col lg:space-y-2 lg:overflow-x-hidden lg:overflow-y-auto lg:pr-1 lg:pb-0">
                {activeChats.map((chat) => (
                  <div
                    key={chat.id}
                    onClick={() => setSelectedChatId(chat.id)}
                    className={`w-[78vw] max-w-[300px] flex-none cursor-pointer rounded-2xl border p-3 transition-all sm:w-[46vw] lg:w-full lg:max-w-none lg:p-3.5 ${
                      selectedChatId === chat.id
                        ? "bg-[#332560]/80 border-purple-400/40 text-white shadow-md"
                        : "bg-white/5 hover:bg-white/10 border-white/5 text-blue-200/80"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-xs font-bold text-purple-200">{chat.user?.anonymousId}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-200 font-medium">
                        {chat.request?.priority || "Средний"}
                      </span>
                    </div>
                    <p className="text-xs text-blue-200/70 truncate">{chat.request?.reason || "Психологическая консультация"}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Right: Live Chat Window */}
          <section className="flex min-h-[62dvh] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111f3f]/80 p-3 shadow-xl backdrop-blur-xl sm:min-h-[65dvh] sm:rounded-3xl sm:p-4 lg:col-span-2 lg:min-h-0">
            {selectedChat ? (
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                <div className="mb-2 flex min-w-0 items-center justify-between border-b border-white/10 pb-3">
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <User className="w-4 h-4 text-purple-300" />
                      <span className="truncate">Клиент: {selectedChat.user?.anonymousId}</span>
                    </h4>
                    <p className="text-[11px] text-blue-300/70">
                      <span className="line-clamp-2">Запрос: {selectedChat.request?.reason || "Консультация"}</span>
                    </p>
                  </div>
                </div>

                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-1 py-3">
                  {messages.map((msg) => (
                    <MessageBubble
                      key={msg.id}
                      content={msg.content}
                      senderType={msg.senderType}
                      senderName={msg.senderName}
                      createdAt={msg.createdAt}
                      contactWarning={msg.contactWarning}
                    />
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                <div className="pt-2">
                  <MessageComposer
                    onSendMessage={handleSendMessage}
                    placeholder="Напишите профессиональный поддерживающий ответ..."
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center space-y-2 p-6 text-center text-xs text-blue-200/70">
                <Stethoscope className="w-12 h-12 opacity-30 text-purple-300" />
                <p>Выберите обращение из списка слева для начала консультации.</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

