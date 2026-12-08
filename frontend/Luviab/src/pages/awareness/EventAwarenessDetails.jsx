
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getPublicEventsApi } from "../../services/eventRegistrationService";
import { resolveUploadUrl } from "../../api";

export default function EventAwarenessDetails() {
  const { id } = useParams();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadEvent = async () => {
      try {
        setLoading(true);
        setError("");

        const events = await getPublicEventsApi();
        const selectedEvent = events.find(
          (item) => String(item.id) === String(id)
        );

        if (
          !selectedEvent ||
          !["UPCOMING", "OPEN"].includes(selectedEvent.status)
        ) {
          setError("Event or awareness programme not found.");
          return;
        }

        setEvent(selectedEvent);
      } catch (err) {
        setError(
          err?.message || "Unable to load event details."
        );
      } finally {
        setLoading(false);
      }
    };

    loadEvent();
  }, [id]);

  if (loading) {
    return <div className="py-16 text-center">Loading details...</div>;
  }

  if (error || !event) {
    return (
      <div className="py-16 text-center">
        <p>{error || "Event not found."}</p>
        <Link to="/awareness" className="text-blue-600 underline">
          Back to Awareness
        </Link>
      </div>
    );
  }

  const formatDate = (date) => {
    if (!date) return "To be announced";

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "long",
        year: "numeric",
      }
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <Link
          to="/awareness"
          className="mb-6 inline-block text-sm text-blue-600 hover:underline"
        >
          ← Back
        </Link>

        {event.imageUrl && (
          <img
            src={resolveUploadUrl(event.imageUrl)}
            alt={event.title}
            className="mb-8 h-72 w-full rounded-2xl object-cover md:h-96"
          />
        )}

        <div className="rounded-2xl bg-white p-6 shadow-sm md:p-10">
          <div className="mb-4 flex flex-wrap gap-2">
            {event.category && (
              <span className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-700">
                {event.category}
              </span>
            )}

            {event.tag && (
              <span className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700">
                {event.tag}
              </span>
            )}
          </div>

          <h1 className="mb-4 text-3xl font-bold text-gray-900 md:text-4xl">
            {event.title}
          </h1>

          {event.shortDescription && (
            <p className="mb-8 text-lg text-gray-600">
              {event.shortDescription}
            </p>
          )}

          <div className="mb-8 grid gap-4 rounded-xl bg-gray-50 p-5 sm:grid-cols-2">
            <div>
              <p className="text-sm text-gray-500">Start date</p>
              <p className="font-semibold">{formatDate(event.startDate)}</p>
            </div>

            <div>
              <p className="text-sm text-gray-500">End date</p>
              <p className="font-semibold">{formatDate(event.endDate)}</p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Time</p>
              <p className="font-semibold">
                {[event.startTime, event.endTime].filter(Boolean).join(" - ") || "To be announced"}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Mode</p>
              <p className="font-semibold">{event.mode || "To be announced"}</p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Venue</p>
              <p className="font-semibold">{event.venue || "To be announced"}</p>
            </div>

            <div>
              <p className="text-sm text-gray-500">City</p>
              <p className="font-semibold">{event.city || "To be announced"}</p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Participation fee</p>
              <p className="font-semibold">
                {Number(event.fee) === 0 ? "Free" : `₹${event.fee}`}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Maximum participants</p>
              <p className="font-semibold">
                {event.maxParticipants || "Not specified"}
              </p>
            </div>
          </div>

          {event.description && (
            <section className="mb-8">
              <h2 className="mb-3 text-xl font-bold">About</h2>
              <p className="whitespace-pre-line leading-7 text-gray-700">
                {event.description}
              </p>
            </section>
          )}

          {event.objectives && (
            <section className="mb-8">
              <h2 className="mb-3 text-xl font-bold">Objectives</h2>
              <p className="whitespace-pre-line leading-7 text-gray-700">
                {event.objectives}
              </p>
            </section>
          )}

          {event.highlights && (
            <section className="mb-8">
              <h2 className="mb-3 text-xl font-bold">Highlights</h2>
              <p className="whitespace-pre-line leading-7 text-gray-700">
                {event.highlights}
              </p>
            </section>
          )}

          {event.eligibility && (
            <section className="mb-8">
              <h2 className="mb-3 text-xl font-bold">Eligibility</h2>
              <p className="whitespace-pre-line leading-7 text-gray-700">
                {event.eligibility}
              </p>
            </section>
          )}

          {event.benefits && (
            <section className="mb-8">
              <h2 className="mb-3 text-xl font-bold">Benefits</h2>
              <p className="whitespace-pre-line leading-7 text-gray-700">
                {event.benefits}
              </p>
            </section>
          )}

          {event.targetAudience && (
            <section className="mb-8">
              <h2 className="mb-3 text-xl font-bold">Who can participate?</h2>
              <p className="whitespace-pre-line leading-7 text-gray-700">
                {event.targetAudience}
              </p>
            </section>
          )}

          {event.volunteerRequirements && (
            <section className="mb-8">
              <h2 className="mb-3 text-xl font-bold">Volunteer requirements</h2>
              <p className="whitespace-pre-line leading-7 text-gray-700">
                {event.volunteerRequirements}
              </p>
            </section>
          )}

          {(event.organizerName || event.organizerEmail || event.organizerPhone) && (
            <section className="mb-8">
              <h2 className="mb-3 text-xl font-bold">Organizer details</h2>
              {event.organizerName && <p>{event.organizerName}</p>}
              {event.organizerEmail && <p>{event.organizerEmail}</p>}
              {event.organizerPhone && <p>{event.organizerPhone}</p>}
            </section>
          )}

          {event.brochureUrl && (
            <a
              href={event.brochureUrl}
              target="_blank"
              rel="noreferrer"
              className="mb-6 inline-block text-blue-600 underline"
            >
              View brochure
            </a>
          )}

          <div className="mt-8">
            {event.status === "OPEN" ? (
              <Link
                to={`/awareness/register?e=${event.id}`}
                className="inline-block rounded-lg bg-blue-600 px-7 py-3 font-semibold text-white hover:bg-blue-700"
              >
                Register Now
              </Link>
            ) : (
              <p className="text-sm font-medium text-gray-600">
                Registration will open soon.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
