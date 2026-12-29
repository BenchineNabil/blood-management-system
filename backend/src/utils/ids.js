
export function formatDonorId(id) {
    return `DR-${String(id).padStart(6, "0")}`;
}

export function formatDonationId(id) {
    return `DN-${String(id).padStart(6, "0")}`;
}

export function formatRequestId(id) {
    return `RQ-${String(id).padStart(6, "0")}`;
}

export function formatBloodBagId(id, collectionDate) {
    const date = String(collectionDate)
        .slice(0, 10)
        .replace(/-/g, "")
        .slice(2);

    return `BG-${date}-${String(id).padStart(4, "0")}`;
}

export function parseNumericId(value, prefix) {
    const cleaned = String(value).replace(
        new RegExp(`^${prefix}-`, "i"),
        ""
    );

    if (!/^\d+$/.test(cleaned)) {
        return null;
    }

    const id = Number(cleaned);

    return Number.isSafeInteger(id) && id > 0
        ? id
        : null;
}
