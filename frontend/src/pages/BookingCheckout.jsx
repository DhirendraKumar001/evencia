import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Loader from "../components/common/Loader";
import { useAuth, useBookings } from "../hooks/useAuth";
import { bookingService } from "../services/booking.service";
import { eventService } from "../services/event.service";
import { paymentService } from "../services/payment.service";
import { formatDate, formatPrice } from "../utils/formatDate";

export default function BookingCheckout() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const { createBooking } = useBookings();
  const [event, setEvent] = useState(null);
  const [now, setNow] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [paymentConfirmation, setPaymentConfirmation] = useState(null);
  useEffect(() => {
    let active = true;
    eventService
      .get(id)
      .then((result) => {
        if (active) {
          setEvent(result);
          setNow(Date.now());
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [id]);
  const eventHasStarted =
    event && now !== null && new Date(event.date).getTime() <= now;
  const confirmPayment = async (confirmation) => {
    setError("");
    setSubmitting(true);
    try {
      const booking = await bookingService.verifyPayment(
        confirmation.bookingId,
        confirmation.payment,
        token,
      );
      navigate("/payment-success", { state: { booking, event } });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };
  const submit = async (e) => {
    e.preventDefault();
    if (paymentConfirmation) return;
    if (!event?.availableSeats || eventHasStarted) {
      setError("Tickets are not available for this event.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      if (Number(event.price) === 0) {
        const booking = await createBooking(id, Number(quantity));
        navigate("/payment-success", { state: { booking, event } });
        return;
      }

      const order = await bookingService.createPaymentOrder(
        id,
        Number(quantity),
        token,
      );
      let paymentCompleted = false;
      try {
        await paymentService.startCheckout({
          order,
          user,
          onSuccess: async (payment) => {
            paymentCompleted = true;
            const confirmation = { bookingId: order.bookingId, payment };
            setPaymentConfirmation(confirmation);
            await confirmPayment(confirmation);
          },
          onDismiss: async () => {
            if (!paymentCompleted) {
              try {
                await bookingService.cancel(order.bookingId, token);
              } catch (err) {
                setError(err.message);
              }
            }
            setSubmitting(false);
          },
          onFailure: (message) => {
            setError(message);
            setSubmitting(false);
          },
        });
      } catch (err) {
        try {
          await bookingService.cancel(order.bookingId, token);
        } catch (cleanupError) {
          setError(
            `${err.message} Reservation cleanup failed: ${cleanupError.message}`,
          );
          return;
        }
        throw err;
      }
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };
  if (!event && !error)
    return (
      <main className="main-content">
        <Loader label="Preparing checkout…" />
      </main>
    );
  return (
    <main className="main-content page-section">
      <div className="container">
        <div className="form-card">
          <div className="eyebrow">One more step</div>
          <h1>Reserve your spot.</h1>
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          {event ? (
            <>
              <div className="panel" style={{ margin: "22px 0" }}>
                <h3>{event.title}</h3>
                <p className="muted" style={{ marginBottom: 0 }}>
                  {formatDate(event.date)} · {event.location}
                </p>
              </div>
              <form onSubmit={submit}>
                <div className="form-field">
                  <label htmlFor="quantity">Number of tickets</label>
                  <input
                    id="quantity"
                    type="number"
                    min="1"
                    max={event.availableSeats}
                    required
                    disabled={
                      !event.availableSeats ||
                      eventHasStarted ||
                      Boolean(paymentConfirmation)
                    }
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </div>
                <p>
                  <strong>
                    Total:{" "}
                    {formatPrice(
                      event.price * Number(quantity),
                      event.currency,
                    )}
                  </strong>
                </p>
                {Number(event.price) > 0 && (
                  <p className="muted" style={{ fontSize: ".85rem" }}>
                    Payment is processed securely by Razorpay. The event’s
                    listed currency is used; no currency conversion is applied.
                  </p>
                )}
                {!event.availableSeats || eventHasStarted ? (
                  <div className="form-error">
                    Tickets are not available for this event.
                  </div>
                ) : null}
                {paymentConfirmation ? (
                  <button
                    className="button"
                    type="button"
                    disabled={submitting}
                    onClick={() => confirmPayment(paymentConfirmation)}
                  >
                    {submitting
                      ? "Verifying payment…"
                      : "Retry payment verification"}
                  </button>
                ) : (
                  <button
                    className="button"
                    disabled={
                      submitting || !event.availableSeats || eventHasStarted
                    }
                  >
                    {submitting
                      ? "Preparing secure checkout…"
                      : Number(event.price) > 0
                        ? "Pay securely with Razorpay"
                        : "Confirm free reservation"}
                  </button>
                )}
              </form>
            </>
          ) : (
            <Link to="/events">Browse events</Link>
          )}
        </div>
      </div>
    </main>
  );
}
