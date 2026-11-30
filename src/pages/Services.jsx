import { useState } from "react";
import {
  CalendarDays,
  Check,
  Clock3,
  MapPin,
  Music2,
  Users,
} from "lucide-react";

import Header from "../components/Header.jsx";
import Navibar from "../components/Navibar.jsx";
import Card from "../components/Card.jsx";
import Button from "../components/Button.jsx";

const serviceFilters = ["All", "Worship", "Fellowship", "Study", "Outreach"];

const services = [
  {
    id: "midweek",
    category: "Fellowship",
    title: "Midweek Fellowship",
    description: "An evening to reconnect, share a meal and encourage one another.",
    date: "Wednesday, 2 December",
    time: "5:00 PM – 6:30 PM",
    venue: "MUST Campus, Student Centre",
  },
  {
    id: "sunday",
    category: "Worship",
    title: "Sunday Worship Service",
    description: "Worship, prayer and a message from God's Word. Everyone is welcome.",
    date: "Sunday, 6 December",
    time: "9:00 AM – 12:00 PM",
    venue: "MUST Campus, Main Hall",
  },
  {
    id: "bible-study",
    category: "Study",
    title: "Campus Bible Study",
    description: "Explore this week's passage together in a welcoming small group.",
    date: "Tuesday, 8 December",
    time: "5:30 PM – 6:30 PM",
    venue: "Library Seminar Room 2",
  },
  {
    id: "outreach",
    category: "Outreach",
    title: "Community Care Outreach",
    description: "Join the student team for a morning of practical service in our community.",
    date: "Saturday, 12 December",
    time: "8:30 AM – 11:30 AM",
    venue: "Meet at the Student Centre",
  },
];

export default function Services() {
  const [activeFilter, setActiveFilter] = useState("All");
  const [registeredServices, setRegisteredServices] = useState([]);

  const visibleServices =
    activeFilter === "All"
      ? services
      : services.filter((service) => service.category === activeFilter);

  const toggleRegistration = (serviceId) => {
    setRegisteredServices((current) =>
      current.includes(serviceId)
        ? current.filter((id) => id !== serviceId)
        : [...current, serviceId],
    );
  };

  return (
    <div className="min-h-screen bg-[#F2F2F2] text-gray-900">
      <Header />

      <main className="mx-auto max-w-3xl px-4 pb-32 pt-6 md:px-8">
        <section className="mb-7">
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">
            Gather, grow, serve
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Services &amp; Events</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-gray-500">
            Find a place to worship, learn and connect with the MUST AoG community.
          </p>
        </section>

        <Card className="mb-7 overflow-hidden bg-gray-900 text-white">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10">
              <Music2 size={23} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-300">
                Every Sunday
              </p>
              <h2 className="mt-1 text-xl font-semibold">Sunday Worship</h2>
              <p className="mt-2 text-sm leading-6 text-gray-300">
                Our weekly gathering for worship, prayer and the Word.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 border-t border-white/10 pt-4 text-sm text-gray-300 sm:grid-cols-2">
            <span className="flex items-center gap-2">
              <Clock3 size={16} /> 9:00 AM – 12:00 PM
            </span>
            <span className="flex items-center gap-2">
              <MapPin size={16} /> MUST Campus, Main Hall
            </span>
          </div>
        </Card>

        <section aria-labelledby="upcoming-services-heading">
          <div className="mb-4 flex items-end justify-between px-1">
            <div>
              <h2 id="upcoming-services-heading" className="text-lg font-semibold">
                Upcoming gatherings
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {visibleServices.length} upcoming{" "}
                {visibleServices.length === 1 ? "gathering" : "gatherings"}
              </p>
            </div>
            <CalendarDays size={20} className="mb-1 text-gray-400" />
          </div>

          <div className="mb-4 flex gap-2 overflow-x-auto pb-2" aria-label="Filter gatherings">
            {serviceFilters.map((filter) => (
              <button
                key={filter}
                type="button"
                aria-pressed={activeFilter === filter}
                onClick={() => setActiveFilter(filter)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 ${
                  activeFilter === filter
                    ? "bg-gray-900 text-white"
                    : "bg-white text-gray-500 hover:bg-gray-100"
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {visibleServices.map((service) => {
              const isRegistered = registeredServices.includes(service.id);

              return (
                <Card key={service.id}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <span className="rounded-full bg-gray-100 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                        {service.category}
                      </span>
                      <h3 className="mt-3 text-lg font-semibold">{service.title}</h3>
                    </div>
                    <Users size={20} className="mt-1 shrink-0 text-gray-400" />
                  </div>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    {service.description}
                  </p>

                  <div className="mt-5 space-y-3 text-sm text-gray-500">
                    <p className="flex items-center gap-3">
                      <CalendarDays size={17} className="shrink-0" />
                      {service.date}
                    </p>
                    <p className="flex items-center gap-3">
                      <Clock3 size={17} className="shrink-0" />
                      {service.time}
                    </p>
                    <p className="flex items-center gap-3">
                      <MapPin size={17} className="shrink-0" />
                      {service.venue}
                    </p>
                  </div>

                  <Button
                    variant={isRegistered ? "light" : "primary"}
                    size="lg"
                    className="mt-6 w-full"
                    aria-pressed={isRegistered}
                    onClick={() => toggleRegistration(service.id)}
                  >
                    {isRegistered ? <Check size={18} /> : null}
                    {isRegistered ? "You're on the list" : "I'm interested"}
                  </Button>
                </Card>
              );
            })}
          </div>
        </section>
      </main>

      <Navibar />
    </div>
  );
}
