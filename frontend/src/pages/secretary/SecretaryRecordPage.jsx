import { Link } from "react-router-dom";
import { useState } from "react";
import useRoleRecords from "../../context/useRoleRecords.js";
import Card from "../../components/Card.jsx";
import Header from "../../components/Header.jsx";
import { rolePageContent } from "../../data/rolePages.js";

const secretaryPages = [
  { label: "Announcements", href: "/secretary/announcements" },
  { label: "Birthdays", href: "/secretary/birthdays" },
  { label: "Upcoming services", href: "/secretary/upcoming-services" },
];

const recordTypes = {
  announcements: {
    title: "Announcements",
    description: "Share important updates with the church community.",
    fields: [
      { name: "title", label: "Announcement title", type: "text" },
      { name: "body", label: "Message", type: "textarea" },
    ],
  },
  birthdays: {
    title: "Birthdays",
    description: "Add birthdays to the church community calendar.",
    fields: [
      { name: "name", label: "Full name", type: "text" },
      { name: "date", label: "Birthday", type: "date" },
    ],
  },
  services: {
    title: "Upcoming services",
    description: "Publish the details of an upcoming church service.",
    fields: [
      { name: "title", label: "Service name", type: "text" },
      { name: "date", label: "Date", type: "date" },
      { name: "time", label: "Time", type: "time" },
      { name: "location", label: "Location", type: "text" },
    ],
  },
};

function formatDate(value) {
  if (!value) return "";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    dateStyle: "long",
  });
}

export default function SecretaryRecordPage({ type }) {
  const definition = recordTypes[type];
  const { records, addRecord, isLoading, error } = useRoleRecords();
  const [formError, setFormError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const record = Object.fromEntries(formData.entries());
    setFormError("");
    try {
      await addRecord(type, "secretary", record);
      form.reset();
    } catch (submitError) {
      setFormError(submitError.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F2F2] text-gray-900">
      <Header />
      <main className="mx-auto max-w-3xl px-4 pb-20 pt-8 md:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">
          {rolePageContent.secretary.label} workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          {definition.title}
        </h1>
        <p className="mt-2 text-sm leading-6 text-gray-500">
          {definition.description}
        </p>
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            Could not connect to the app database: {error}
          </p>
        )}

        <nav aria-label="Secretary pages" className="mt-5 flex flex-wrap gap-2">
          {secretaryPages.map((page) => (
            <Link
              key={page.label}
              to={page.href}
              className="rounded-full bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100"
            >
              {page.label}
            </Link>
          ))}
        </nav>

        <Card className="mt-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {definition.fields.map((field) => (
              <div key={field.name}>
                <label
                  htmlFor={field.name}
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  {field.label}
                </label>
                {field.type === "textarea" ? (
                  <textarea
                    id={field.name}
                    name={field.name}
                    required
                    rows={4}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-gray-400 focus:bg-white"
                  />
                ) : (
                  <input
                    id={field.name}
                    name={field.name}
                    type={field.type}
                    required
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-gray-400 focus:bg-white"
                  />
                )}
              </div>
            ))}
            {formError && (
              <p role="alert" className="text-sm text-red-700">{formError}</p>
            )}
            <button
              type="submit"
              disabled={isLoading}
              className="rounded-xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-gray-800"
            >
              {type === "announcements"
                ? "Post announcement"
                : type === "birthdays"
                  ? "Add birthday"
                  : "Schedule service"}
            </button>
          </form>
        </Card>

        <section className="mt-8 space-y-3" aria-label={`Posted ${definition.title.toLowerCase()}`}>
          <h2 className="text-lg font-semibold">Posted {definition.title.toLowerCase()}</h2>
          {isLoading ? (
            <p className="rounded-2xl bg-white p-5 text-sm text-gray-500">
              Loading records...
            </p>
          ) : records[type].length === 0 ? (
            <p className="rounded-2xl bg-white p-5 text-sm text-gray-500">
              Nothing posted yet.
            </p>
          ) : (
            records[type].map((record) => (
              <Card key={record.id}>
                <h3 className="font-semibold">
                  {record.title || record.name}
                </h3>
                {record.body && (
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                    {record.body}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
                  {record.date && <span>{formatDate(record.date)}</span>}
                  {record.time && <span>{record.time}</span>}
                  {record.location && <span>{record.location}</span>}
                </div>
              </Card>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
