import { useState } from "react";
import {
  CalendarDays,
  Check,
  Clock3,
  Heart,
  MapPin,
  MessageCircleHeart,
  Plus,
  UserRound,
  UsersRound,
} from "lucide-react";

import Header from "../components/Header.jsx";
import Navibar from "../components/Navibar.jsx";
import Card from "../components/Card.jsx";
import Button from "../components/Button.jsx";

const members = [
  { name: "Lucas Aaron", role: "Cell leader", initials: "LA" },
  { name: "Jenipher Lopez", role: "Worship", initials: "JL" },
  { name: "Peter Banda", role: "Member", initials: "PB" },
  { name: "Thoko Mbewe", role: "Member", initials: "TM" },
];

export default function MyCell() {
  const [isAttending, setIsAttending] = useState(false);
  const [prayerRequest, setPrayerRequest] = useState("");
  const [requests, setRequests] = useState([
    {
      id: 1,
      author: "Jenipher",
      message: "Please pray for focus and strength during exam week.",
      time: "Yesterday",
      prayed: false,
    },
    {
      id: 2,
      author: "Peter",
      message: "Thankful for a safe journey home this weekend.",
      time: "2 days ago",
      prayed: true,
    },
  ]);
  const [formMessage, setFormMessage] = useState("");

  const submitPrayerRequest = (event) => {
    event.preventDefault();
    const message = prayerRequest.trim();

    if (!message) {
      setFormMessage("Write a short request before sharing it with your cell.");
      return;
    }

    setRequests((current) => [
      {
        id: Date.now(),
        author: "You",
        message,
        time: "Just now",
        prayed: false,
      },
      ...current,
    ]);
    setPrayerRequest("");
    setFormMessage("Your request has been added to this cell's prayer list.");
  };

  const togglePrayer = (requestId) => {
    setRequests((current) =>
      current.map((request) =>
        request.id === requestId
          ? { ...request, prayed: !request.prayed }
          : request,
      ),
    );
  };

  return (
    <div className="min-h-screen bg-[#F2F2F2] text-gray-900">
      <Header />

      <main className="mx-auto max-w-3xl px-4 pb-32 pt-6 md:px-8">
        <section className="mb-7">
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">
            Your community
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">My Cell</h1>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            Stay connected, grow in faith and support one another through the week.
          </p>
        </section>

        <Card className="mb-6 bg-gray-900 text-white">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="rounded-full bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-gray-200">
                Campus Cell
              </span>
              <h2 className="mt-4 text-2xl font-bold">MUST Campus Cell</h2>
              <p className="mt-2 text-sm leading-6 text-gray-300">
                A small community for students to share life and follow Jesus together.
              </p>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10">
              <UsersRound size={23} />
            </div>
          </div>
          <div className="mt-6 grid gap-3 border-t border-white/10 pt-4 text-sm text-gray-300 sm:grid-cols-2">
            <span className="flex items-center gap-2">
              <CalendarDays size={16} /> Thursdays
            </span>
            <span className="flex items-center gap-2">
              <Clock3 size={16} /> 5:00 PM – 6:30 PM
            </span>
            <span className="flex items-center gap-2 sm:col-span-2">
              <MapPin size={16} /> Student Centre, Room 3
            </span>
          </div>
        </Card>

        <Card className="mb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100">
              <CalendarDays size={19} className="text-gray-600" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-400">Next gathering</p>
              <h2 className="mt-1 font-semibold">Thursday, 3 December</h2>
            </div>
          </div>
          <p className="mt-4 text-sm leading-6 text-gray-500">
            Bring a friend and join us for a shared meal, conversation and a short Bible reflection.
          </p>
          <Button
            variant={isAttending ? "light" : "primary"}
            className="mt-4 w-full"
            aria-pressed={isAttending}
            onClick={() => setIsAttending((current) => !current)}
          >
            {isAttending ? <Check size={18} /> : null}
            {isAttending ? "You're on the list" : "Count me in"}
          </Button>
        </Card>

        <section className="mb-7" aria-labelledby="cell-members-heading">
          <div className="mb-4 flex items-center justify-between px-1">
            <div>
              <h2 id="cell-members-heading" className="text-lg font-semibold">
                Your people
              </h2>
              <p className="mt-1 text-sm text-gray-500">{members.length} cell members</p>
            </div>
            <UsersRound size={20} className="text-gray-400" />
          </div>
          <Card padding="none">
            {members.map((member, index) => (
              <div
                key={member.name}
                className={`flex items-center gap-4 px-5 py-4 ${
                  index !== members.length - 1 ? "border-b border-gray-100" : ""
                }`}
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-600">
                  {member.initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{member.name}</p>
                  <p className="mt-1 text-xs text-gray-400">{member.role}</p>
                </div>
                {index === 0 ? (
                  <UserRound size={18} className="text-gray-400" />
                ) : null}
              </div>
            ))}
          </Card>
        </section>

        <section aria-labelledby="prayer-requests-heading">
          <div className="mb-4 flex items-center justify-between px-1">
            <div>
              <h2 id="prayer-requests-heading" className="text-lg font-semibold">
                Prayer &amp; praise
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Share what’s on your heart with your cell.
              </p>
            </div>
            <MessageCircleHeart size={20} className="text-gray-400" />
          </div>

          <Card className="mb-4">
            <form onSubmit={submitPrayerRequest}>
              <label
                htmlFor="prayer-request"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Add a prayer request
              </label>
              <textarea
                id="prayer-request"
                value={prayerRequest}
                onChange={(event) => {
                  setPrayerRequest(event.target.value);
                  setFormMessage("");
                }}
                rows={3}
                maxLength={300}
                placeholder="Share a request or something you’re thankful for…"
                className="w-full resize-y rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-gray-400 focus:bg-white focus-visible:ring-2 focus-visible:ring-gray-200"
              />
              <div className="mt-3 flex items-center justify-between gap-3">
                <p aria-live="polite" className="text-xs text-gray-500">
                  {formMessage || `${prayerRequest.length}/300 characters`}
                </p>
                <Button type="submit" size="sm">
                  <Plus size={16} /> Share
                </Button>
              </div>
            </form>
          </Card>

          <div className="space-y-3">
            {requests.map((request) => (
              <Card key={request.id} padding="md">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-600">
                    {request.author
                      .split(" ")
                      .map((part) => part[0])
                      .join("")}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold">{request.author}</p>
                      <span className="shrink-0 text-xs text-gray-400">{request.time}</span>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-gray-500">
                      {request.message}
                    </p>
                    <button
                      type="button"
                      aria-pressed={request.prayed}
                      onClick={() => togglePrayer(request.id)}
                      className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 ${
                        request.prayed
                          ? "bg-rose-50 text-rose-700"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {request.prayed ? <Check size={14} /> : <Heart size={14} />}
                      {request.prayed ? "Prayed" : "I prayed"}
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <Navibar />
    </div>
  );
}
