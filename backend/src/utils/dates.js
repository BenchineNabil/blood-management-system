
const DONATION_INTERVAL_DAYS = 56;

export function getNextEligibleDate(lastDonation) {
    if (!lastDonation) {
        return null;
    }

    const datePart = lastDonation.slice(0, 10);

    const [year, month, day] = datePart
        .split("-")
        .map(Number);

    const date = new Date(
        Date.UTC(year, month - 1, day)
    );

    date.setUTCDate(
        date.getUTCDate() + DONATION_INTERVAL_DAYS
    );

    return date.toISOString().slice(0, 10);
}

export function getDaysSince(dateString) {
    if (!dateString) {
        return null;
    }

    const datePart = dateString.slice(0, 10);

    const [year, month, day] = datePart
        .split("-")
        .map(Number);

    const date = Date.UTC(year, month - 1, day);

    const today = new Date();

    const todayUTC = Date.UTC(
        today.getUTCFullYear(),
        today.getUTCMonth(),
        today.getUTCDate()
    );

    return Math.floor(
        (todayUTC - date) / (1000 * 60 * 60 * 24)
    );
}

export function getDaysLeft(expirationDate) {
    if (!expirationDate) {
        return null;
    }

    const datePart = expirationDate.slice(0, 10);

    const [year, month, day] = datePart
        .split("-")
        .map(Number);

    const today = new Date();

    const todayUTC = Date.UTC(
        today.getUTCFullYear(),
        today.getUTCMonth(),
        today.getUTCDate()
    );

    const expirationUTC = Date.UTC(
        year,
        month - 1,
        day
    );

    if (Number.isNaN(expirationUTC)) {
        return null;
    }

    return Math.ceil(
        (expirationUTC - todayUTC) / (1000 * 60 * 60 * 24)
    );
}

export function isExpired(expirationDate) {
    const daysLeft = getDaysLeft(expirationDate);

    return daysLeft !== null && daysLeft < 0;
}
