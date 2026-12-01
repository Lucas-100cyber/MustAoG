import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";
import Card from "./Card.jsx";
import Header from "./Header.jsx";
import useRoleRecords from "../context/useRoleRecords.js";
import { rolePageContent, rolePageLabels } from "../data/rolePages.js";

function roleUrl(role, page) {
  return `/${role}/${page}`;
}

function displayValue(value) {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
      dateStyle: "long",
    });
  }
  return value;
}

export default function RolePage({ role, page }) {
  const content = rolePageContent[role];
  const pageContent = content.pages[page];
  const isOverview = page === "home" || page === "dashboard";
  const { records, addRecord, isLoading, error } = useRoleRecords();
  const announcements = records.announcements.slice(0, 3);
  const birthdays = records.birthdays.slice(0, 3);
  const [formError, setFormError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setFormError("");
    try {
      await addRecord(page, role, Object.fromEntries(formData.entries()));
      form.reset();
    } catch (submitError) {
      setFormError(submitError.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F2F2] text-gray-900">
      <Header />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-8 md:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">
          {content.label} workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          {pageContent.heading}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
          {pageContent.description}
        </p>
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            Could not connect to the app database: {error}
          </p>
        )}

        <nav
          aria-label={`${content.label} pages`}
          className="my-6 flex flex-wrap gap-2"
        >
          {rolePageLabels.map(({ key, label }) => (
            <Link
              key={key}
              to={roleUrl(role, key)}
              aria-current={page === key ? "page" : undefined}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                page === key
                  ? "bg-gray-900 text-white"
                  : "bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>

        {isOverview ? (
          <>
            <section
              aria-label={`${content.label} quick links`}
              className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
            >
              {pageContent.cards.map((card) => (
                <Card key={card.title} className="flex min-h-48 flex-col">
                  <h2 className="text-base font-semibold">{card.title}</h2>
                  <p className="mt-2 flex-1 text-sm leading-6 text-gray-500">
                    {card.description}
                  </p>
                  <Link
                    to={card.href || roleUrl(role, card.page)}
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-gray-900 hover:text-gray-600"
                  >
                    Open page <ArrowRight size={16} />
                  </Link>
                </Card>
              ))}
            </section>
            {(announcements.length > 0 || birthdays.length > 0) && (
              <section className="mt-8 grid gap-4 md:grid-cols-2">
                {announcements.length > 0 && (
                  <Card>
                    <h2 className="mb-3 text-lg font-semibold">
                      Church announcements
                    </h2>
                    <ul className="space-y-3">
                      {announcements.map((record) => (
                        <li key={record.id}>
                          <p className="text-sm font-semibold">{record.title}</p>
                          <p className="mt-1 text-sm leading-5 text-gray-500">
                            {record.body}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}
                {birthdays.length > 0 && (
                  <Card>
                    <h2 className="mb-3 text-lg font-semibold">
                      Upcoming birthdays
                    </h2>
                    <ul className="space-y-2">
                      {birthdays.map((record) => (
                        <li
                          key={record.id}
                          className="flex justify-between gap-3 text-sm"
                        >
                          <span className="font-medium">{record.name}</span>
                          <span className="text-gray-500">
                            {displayValue(record.date)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}
              </section>
            )}
          </>
        ) : (
          <Card>
            <h2 className="mb-5 text-lg font-semibold">
              {pageContent.action.title}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              {pageContent.action.fields.map((field) => (
                <div key={field.name}>
                  <label
                    htmlFor={`${role}-${page}-${field.name}`}
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    {field.label}
                  </label>
                  {field.type === "textarea" ? (
                    <textarea
                      id={`${role}-${page}-${field.name}`}
                      name={field.name}
                      required={field.required !== false}
                      rows={4}
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-gray-400 focus:bg-white"
                    />
                  ) : (
                    <input
                      id={`${role}-${page}-${field.name}`}
                      name={field.name}
                      type={field.type}
                      required={field.required !== false}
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
                {pageContent.action.title}
              </button>
            </form>
          </Card>
        )}

        {!isOverview && (
          <section className="mt-8 space-y-3" aria-label="Recent activity">
            <h2 className="text-lg font-semibold">Recent activity</h2>
            {isLoading ? (
              <p className="text-sm text-gray-500">Loading records...</p>
            ) : records[page].length === 0 ? (
              <p className="rounded-2xl bg-white p-5 text-sm text-gray-500">
                No records yet.
              </p>
            ) : records[page].map((record) => (
              <Card key={record.id}>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                  Added by {rolePageContent[record.submittedBy]?.label || "user"}
                </p>
                <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                  {Object.entries(record)
                    .filter(([key]) => key !== "id" && key !== "submittedBy")
                    .map(([key, value]) => (
                      <div key={key}>
                        <dt className="text-xs font-medium capitalize text-gray-400">
                          {key}
                        </dt>
                        <dd className="mt-0.5 whitespace-pre-wrap text-sm text-gray-800">
                          {displayValue(value)}
                        </dd>
                      </div>
                    ))}
                </dl>
              </Card>
            ))}
          </section>
        )}
        <p className="mt-8 text-center text-xs text-gray-400">
          Your workspace and available actions are based on your signed-in account.
        </p>
      </main>
    </div>
  );
}
