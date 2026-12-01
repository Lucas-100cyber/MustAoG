import { Link } from "react-router-dom";
import Header from "../components/Header.jsx";
import Navibar from "../components/Navibar.jsx";
import Card from "../components/Card.jsx";
import Button from "../components/Button.jsx";

import {
  BookOpen,
  Users,
  CalendarDays,
  Heart,
  Church,
  HandHeart,
  Music2,
  ChevronRight,
  Bell,
  Sparkles,
  MapPin,
  Clock,
  Cake,
  Send,
  ArrowUpRight,
} from "lucide-react";

export default function Home() {
  // Birthday posts
  const birthdayPosts = [
    {
      id: 1,
      name: "Lucas Aaron",
      date: "Today",
      message:
        "Happy birthday! May God bless you with another wonderful year.",
      initials: "LA",
    },
    {
      id: 2,
      name: "Jenipher Lopez",
      date: "Tomorrow",
      message: "Wishing you joy, peace and God's abundant blessings.",
      initials: "JL",
    },
  ];

  // Upcoming activities
  const upcomingServices = [
    {
      id: 1,
      title: "Sunday Worship Service",
      description:
        "A time of worship, prayer and sharing God's Word.",
      date: "Sunday, 6 December 2026",
      time: "09:00 AM – 12:00 PM",
      venue: "MUST Campus",
      category: "Worship",
    },
    {
      id: 2,
      title: "Midweek Fellowship",
      description:
        "Growing together through fellowship and Bible study.",
      date: "Wednesday, 2 December 2026",
      time: "05:00 PM – 06:30 PM",
      venue: "MUST Campus",
      category: "Fellowship",
    },
  ];

  // Homepage sections
  const sections = [
    {
      title: "Spiritual Growth",
      items: [
        {
          icon: BookOpen,
          title: "Bible Study",
          description: "Grow in the knowledge of God's Word",
          href: "#bible-study",
        },
        {
          icon: HandHeart,
          title: "Prayer",
          description: "Share prayer requests and pray together",
          href: "#prayer",
        },
      ],
    },
    {
      title: "Community",
      items: [
        {
          icon: Users,
          title: "Fellowship",
          description: "Connect with fellow students",
          href: "#fellowship",
        },
        {
          icon: CalendarDays,
          title: "Church Events",
          description: "Discover upcoming activities",
          href: "#events",
        },
        {
          icon: Music2,
          title: "Worship",
          description: "Experience worship and praise",
          href: "#worship",
        },
      ],
    },
    {
      title: "Get Involved",
      items: [
        {
          icon: Heart,
          title: "Ministries",
          description: "Discover opportunities to serve",
          href: "#ministries",
        },
        {
          icon: Church,
          title: "About Our Church",
          description: "Learn about our community and mission",
          href: "#about",
        },
      ],
    },
  ];

  // Activity registration handler
  const handleRegistration = (service) => {
    console.log("Registering for:", service.title);

    // Connect to the registration modal later.
  };

  // Birthday wishes handler
  const handleBirthdayWishes = (person) => {
    console.log("Sending wishes to:", person.name);
  };

  return (
    <div className="min-h-screen bg-[#F2F2F2] text-gray-900">

      {/* Header */}
      <Header />

      <main className="mx-auto w-full max-w-3xl px-4 pb-28 pt-6 md:px-8">

        <section className="mb-8">
          <Card className="relative isolate overflow-hidden bg-gray-900 p-7 text-white sm:p-9">
            <div
              aria-hidden="true"
              className="absolute -right-12 -top-20 -z-10 h-64 w-64 rounded-full border-[32px] border-white/5"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-24 right-24 -z-10 h-48 w-48 rounded-full bg-white/5 blur-2xl"
            />

            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gray-300">
              <Sparkles size={15} />
              MUST Assemblies of God
            </div>
            <h1 className="mt-5 max-w-xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              Faith grows better together.
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-6 text-gray-300 sm:text-base">
              A place to worship, find your people and grow in purpose on campus.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/services"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-gray-900 transition hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900"
              >
                Explore services <ArrowUpRight size={17} />
              </Link>
              <Link
                to="/my-cell"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Find your cell <Users size={17} />
              </Link>
            </div>
          </Card>
        </section>

        {/* Daily Inspiration */}
        <section className="mb-8">

          <h2 className="mb-4 px-2 text-lg font-semibold text-gray-600">
            Daily Inspiration
          </h2>

          <Card>
            <p className="text-lg font-medium leading-7">
              "But seek first his kingdom and his righteousness."
            </p>

            <p className="mt-3 text-xs font-semibold tracking-wider text-blue-400">
              MATTHEW 6:33
            </p>
          </Card>

        </section>

        {/* Upcoming Services */}
        <section className="mb-8">

          <div className="mb-4 flex items-center justify-between px-2">

            <h2 className="text-lg font-semibold text-gray-600">
              Upcoming Services
            </h2>

            <Link
              to="/services"
              className="text-xs font-semibold text-gray-500 transition-colors hover:text-gray-900"
            >
              View all
            </Link>

          </div>

          <div className="space-y-4">

            {upcomingServices.map((service) => (

              <Card key={service.id}>

                {/* Service Header */}
                <div className="flex items-start justify-between">

                  <div>
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                      {service.category}
                    </span>

                    <h3 className="mt-3 text-lg font-semibold">
                      {service.title}
                    </h3>
                  </div>

                  <CalendarDays
                    size={23}
                    className="shrink-0 text-gray-400"
                  />

                </div>

                {/* Description */}
                <p className="mt-2 text-sm leading-6 text-gray-500">
                  {service.description}
                </p>

                {/* Service Details */}
                <div className="mt-5 space-y-3">

                  <div className="flex items-center gap-3 text-sm text-gray-500">
                    <CalendarDays size={17} className="shrink-0" />
                    <span>{service.date}</span>
                  </div>

                  <div className="flex items-center gap-3 text-sm text-gray-500">
                    <Clock size={17} className="shrink-0" />
                    <span>{service.time}</span>
                  </div>

                  <div className="flex items-center gap-3 text-sm text-gray-500">
                    <MapPin size={17} className="shrink-0" />
                    <span>{service.venue}</span>
                  </div>

                </div>

                {/* Registration Button */}
                <Button
                  variant="primary"
                  size="lg"
                  className="mt-6 w-full"
                  onClick={() => handleRegistration(service)}
                >
                  Register for Activity
                </Button>

              </Card>

            ))}

          </div>

        </section>

        {/* Birthday Celebrations */}
        <section className="mb-8">

          <div className="mb-4 flex items-center justify-between px-2">
            <h2 className="text-lg font-semibold text-gray-600">
              Birthday Celebrations
            </h2>

            <Cake size={20} className="text-gray-400" />
          </div>

          <div className="space-y-4">

            {birthdayPosts.map((person) => (

              <Card key={person.id}>

                {/* Profile Initials */}
                <div className="flex items-center gap-4">

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-semibold text-gray-600">
                    {person.initials}
                  </div>

                  {/* Birthday Details */}
                  <div className="min-w-0 flex-1">

                    <h3 className="font-semibold text-gray-900">
                      {person.name}
                    </h3>

                    <p className="mt-1 text-xs font-medium text-gray-400">
                      {person.date}
                    </p>

                  </div>

                  <Cake size={21} className="shrink-0 text-gray-400" />

                </div>

                {/* Birthday Message */}
                <p className="mt-4 text-sm leading-6 text-gray-500">
                  {person.message}
                </p>

                {/* Birthday Wishes */}
                <Button
                  variant="light"
                  size="md"
                  className="mt-4 w-full"
                  onClick={() => handleBirthdayWishes(person)}
                >
                  <Send size={16} />
                  Send Birthday Wishes
                </Button>

              </Card>

            ))}

          </div>

        </section>

        {/* Homepage Sections */}
        {sections.map((section) => (

          <section key={section.title} className="mb-8">

            <h2 className="mb-4 px-2 text-lg font-semibold text-gray-600">
              {section.title}
            </h2>

            <Card padding="none">

              {section.items.map((item, index) => {
                const Icon = item.icon;

                return (
                  <a
                    key={item.title}
                    href={item.href}
                    className={`
                      flex items-center gap-5 px-6 py-5
                      transition-colors hover:bg-gray-50
                      active:bg-gray-100
                      ${
                        index !== section.items.length - 1
                          ? "border-b-2 border-gray-100"
                          : ""
                      }
                    `}
                  >

                    {/* Icon */}
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center text-gray-500">
                      <Icon size={25} strokeWidth={1.8} />
                    </div>

                    {/* Content */}
                    <div className="min-w-0 flex-1">

                      <h3 className="text-base font-semibold text-gray-900">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-sm text-gray-500">
                        {item.description}
                      </p>

                    </div>

                    {/* Navigation Icon */}
                    <ChevronRight
                      size={19}
                      className="shrink-0 text-gray-400"
                    />

                  </a>
                );
              })}

            </Card>

          </section>

        ))}

        {/* Get Connected */}
        <section className="mb-8">

          <h2 className="mb-4 px-2 text-lg font-semibold text-gray-600">
            Get Connected
          </h2>

          <Card>

            <div className="flex items-center gap-4">

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gray-100 text-gray-600">
                <Bell size={23} />
              </div>

              <div>
                <h3 className="font-semibold">
                  Stay Connected
                </h3>

                <p className="mt-1 text-sm leading-5 text-gray-500">
                  Be part of what God is doing in our community.
                </p>
              </div>

            </div>

            {/* Join Our Community */}
            <Link to="/login" className="block">
              <Button
                variant="primary"
                size="lg"
                className="mt-6 w-full"
              >
                Join Our Community
              </Button>
            </Link>

          </Card>

        </section>

        {/* Footer Scripture */}
        <footer className="pb-6 pt-4 text-center">

          <p className="text-sm italic leading-6 text-gray-500">
            "For where two or three gather in my name,
            there am I with them."
          </p>

          <p className="mt-2 text-xs font-semibold text-gray-400">
            MATTHEW 18:20
          </p>

        </footer>

      </main>

      {/* Bottom Navigation */}
      <Navibar />

    </div>
  );
}