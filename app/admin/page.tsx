"use client";

import { ArrowLeft, Bell, CalendarDays, Film, RefreshCw, Ticket, Users } from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const adminSessionStorageKey = "cinemaWorldAdminAuthenticated";

type Booking = {
  id: string;
  movie_title: string;
  show_date: string;
  show_time: string;
  seats: string[];
  contact_name: string;
  contact_email: string;
  total_amount: number;
  created_at: string;
  cinema?: string;
  cinema_branch?: string;
  booking_reference?: string;
  booking_ref?: string;
  status?: string;
};

type AdminBooking = Booking & {
  cinema: string;
  bookingRef: string;
};

const cinemaBranches = [
  "SM Mall of Asia",
  "SM Megamall",
  "SM North EDSA",
  "SM Fairview",
  "SM Aura Premier",
];

const demoBookings: Booking[] = [
  { id: "cw-1048", movie_title: "Spider-Man: Brand New Day", show_date: "2026-07-31", show_time: "7:00 PM", seats: ["F6", "F7"], contact_name: "Mia Santos", contact_email: "mia@example.com", total_amount: 760, created_at: "2026-06-20", cinema: "SM Mall of Asia" },
  { id: "cw-1047", movie_title: "The Odyssey", show_date: "2026-07-17", show_time: "3:30 PM", seats: ["C4"], contact_name: "Daniel Cruz", contact_email: "daniel@example.com", total_amount: 850, created_at: "2026-06-19", cinema: "SM Megamall" },
  { id: "cw-1046", movie_title: "Toy Story 5", show_date: "2026-06-19", show_time: "1:15 PM", seats: ["B2", "B3", "B4"], contact_name: "Lara Reyes", contact_email: "lara@example.com", total_amount: 1140, created_at: "2026-06-18", cinema: "SM North EDSA" },
];

function stableHash(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  }
  return hash >>> 0;
}

function normalizeBooking(booking: Booking, index: number): AdminBooking {
  const year = booking.show_date.match(/^\d{4}/)?.[0]
    ?? booking.created_at.match(/^\d{4}/)?.[0]
    ?? "2026";
  const savedReference = [booking.booking_reference, booking.booking_ref, booking.id]
    .find((reference) => reference && /^CW-\d{4}-\d{4}$/i.test(reference));
  const legacyReference = booking.id.match(/^cw-(\d{1,4})$/i)?.[1];
  const referenceNumber = legacyReference
    ? legacyReference.padStart(4, "0")
    : String(1000 + (stableHash(booking.id || `${booking.movie_title}|${booking.show_date}`) % 9000));
  const cinema = booking.cinema?.trim() || booking.cinema_branch?.trim();

  return {
    ...booking,
    cinema: cinema || cinemaBranches[stableHash(booking.id || String(index)) % cinemaBranches.length],
    bookingRef: savedReference?.toUpperCase() ?? `CW-${year}-${referenceNumber}`,
  };
}

const movieSummary = [
  { label: "Total movie listings", value: "15", detail: "Across all categories", icon: Film },
  { label: "Now showing", value: "5", detail: "Available to book today", icon: Ticket },
  { label: "Advance bookings", value: "10", detail: "Upcoming releases", icon: CalendarDays },
  { label: "Cinema locations", value: "10", detail: "Across Metro Manila", icon: Users },
];

export default function AdminPage() {
  const router = useRouter();
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [bookings, setBookings] = useState<AdminBooking[]>(demoBookings.map(normalizeBooking));
  const [loading, setLoading] = useState(false);
  const [notificationsRead, setNotificationsRead] = useState(false);

  function readReservationRecords() {
    const stored = JSON.parse(
      window.localStorage.getItem("cinemaWorldReservations") ?? "[]",
    ) as Booking[];
    return [...stored, ...demoBookings].slice(0, 20).map(normalizeBooking);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      let authenticated = false;
      try {
        authenticated = window.sessionStorage.getItem(adminSessionStorageKey) === "true";
      } catch (error) {
        console.error(error);
      }

      if (authenticated) {
        setIsAdminAuthenticated(true);
      } else {
        router.replace("/");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => setBookings(readReservationRecords()), 0);
    const handleStorage = () => setBookings(readReservationRecords());
    window.addEventListener("storage", handleStorage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  function refreshBookings() {
    setLoading(true);
    window.setTimeout(() => {
      setBookings(readReservationRecords());
      setLoading(false);
    }, 350);
  }

  function lockAdmin() {
    try {
      window.sessionStorage.removeItem(adminSessionStorageKey);
    } catch (error) {
      console.error(error);
      return;
    }
    setIsAdminAuthenticated(false);
    router.replace("/");
  }

  if (!isAdminAuthenticated) return null;

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <div>
          <Link className="admin-back-link" href="/"><ArrowLeft size={15} /> Back to CinemaWorld</Link>
          <p className="section-kicker">CinemaWorld operations</p>
          <h1>Admin dashboard</h1>
          <p className="admin-intro">Monitor movie listings, cinema locations, and recent reservations from one place.</p>
        </div>
        <div className="admin-header-actions">
          <button className="admin-refresh-button" type="button" onClick={lockAdmin}>
            <ArrowLeft size={15} /> Lock admin
          </button>
          <button className="admin-notification-button" type="button" aria-label="View booking notifications" onClick={() => setNotificationsRead(true)}>
            <Bell size={16} />
            {!notificationsRead && bookings.some((booking) => booking.status === "New") && <span>{bookings.filter((booking) => booking.status === "New").length}</span>}
          </button>
          <button className="admin-refresh-button" type="button" onClick={refreshBookings} disabled={loading}>
            <RefreshCw size={15} /> {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </header>

      <section className="admin-stat-grid" aria-label="CinemaWorld overview">
        {movieSummary.map(({ label, value, detail, icon: Icon }) => (
          <article className="admin-stat-card" key={label}>
            <span className="admin-stat-icon"><Icon size={18} /></span>
            <span className="admin-stat-label">{label}</span>
            <strong>{value}</strong>
            <small>{detail}</small>
          </article>
        ))}
      </section>

      <section className="admin-panel admin-notifications-panel" aria-labelledby="booking-notifications-heading">
        <div className="admin-panel-heading">
          <div>
            <p className="section-kicker">Notifications</p>
            <h2 id="booking-notifications-heading">New booking records</h2>
          </div>
          {!notificationsRead && <span className="admin-live-badge">Unread</span>}
        </div>
        {bookings.some((booking) => booking.status === "New") ? (
          <div className="admin-notification-list">
            {bookings.filter((booking) => booking.status === "New").slice(0, 5).map((booking) => (
              <article className="admin-notification" key={booking.id}>
                <span className="admin-notification-icon"><Ticket size={16} /></span>
                <div>
                  <strong>Booking {booking.bookingRef} — {booking.movie_title}</strong>
                  <p>{booking.cinema} · {booking.seats.join(", ")} · {booking.show_date} · {booking.show_time}</p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="admin-empty-state">New reservations will appear here.</p>
        )}
      </section>

      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <p className="section-kicker">Bookings</p>
            <h2>Recent reservations</h2>
          </div>
          <span className="admin-live-badge">Demo data</span>
        </div>
        {loading ? (
          <p className="admin-empty-state">Refreshing reservations...</p>
        ) : bookings.length === 0 ? (
          <p className="admin-empty-state">No reservations are available yet.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Booking Ref</th><th>Cinema Branch</th><th>Movie</th><th>Schedule</th><th>Seats</th><th>Total</th></tr>
              </thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>{booking.bookingRef}</td>
                    <td>{booking.cinema}</td>
                    <td>{booking.movie_title}</td>
                    <td>{booking.show_date}<span>{booking.show_time}</span></td>
                    <td>{booking.seats.join(", ")}</td>
                    <td>₱{Number(booking.total_amount).toLocaleString("en-PH", { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
