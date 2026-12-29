
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS donors (
    donor_id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    date_of_birth TEXT NOT NULL,
    sex TEXT NOT NULL CHECK (sex IN ('M', 'F')),
    address TEXT NOT NULL,
    phone TEXT NOT NULL,
    wants_reminder INTEGER NOT NULL DEFAULT 0
        CHECK (wants_reminder IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    blood_type TEXT CHECK (
        blood_type IN (
            'A+', 'A-', 'B+', 'B-',
            'AB+', 'AB-', 'O+', 'O-'
        )
    )
);


CREATE TABLE IF NOT EXISTS donations (
    donation_id INTEGER PRIMARY KEY AUTOINCREMENT,
    donor_id INTEGER NOT NULL,
    donation_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (donor_id)
        REFERENCES donors(donor_id)
);



CREATE TABLE IF NOT EXISTS blood_units (
    unit_id INTEGER PRIMARY KEY AUTOINCREMENT,
    donation_id INTEGER NOT NULL,

    blood_type TEXT NOT NULL CHECK (
        blood_type IN (
            'A+', 'A-', 'B+', 'B-',
            'AB+', 'AB-', 'O+', 'O-'
        )
    ),

    collection_date TEXT NOT NULL,
    expiration_date TEXT NOT NULL,

    volume_ml INTEGER CHECK (
        volume_ml IS NULL OR volume_ml > 0
    ),

    status TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (
        status IN (
            'AVAILABLE',
            'RESERVED',
            'USED',
            'EXPIRED',
            'DISCARDED'
        )
    ),

    storage_location TEXT,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (donation_id)
        REFERENCES donations(donation_id)
);



CREATE TABLE IF NOT EXISTS blood_unit_movements (
    movement_id INTEGER PRIMARY KEY AUTOINCREMENT,
    unit_id INTEGER NOT NULL,

    movement_type TEXT NOT NULL CHECK (
        movement_type IN (
            'RESERVED',
            'RELEASED',
            'USED',
            'DISCARDED',
            'EXPIRED'
        )
    ),

    movement_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    destination TEXT,
    reason TEXT,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (unit_id)
        REFERENCES blood_units(unit_id)
        ON DELETE CASCADE
);


CREATE TABLE IF NOT EXISTS blood_requests (
    request_id INTEGER PRIMARY KEY AUTOINCREMENT,

    requester_name TEXT NOT NULL,
    hospital_name TEXT,
    contact_phone TEXT NOT NULL,

    request_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    urgency TEXT NOT NULL DEFAULT 'NORMAL' CHECK (
        urgency IN (
            'LOW',
            'NORMAL',
            'HIGH',
            'URGENT'
        )
    ),

    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (
        status IN (
            'PENDING',
            'APPROVED',
            'PARTIALLY_FULFILLED',
            'FULFILLED',
            'REJECTED',
            'CANCELLED'
        )
    ),

    notes TEXT,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE IF NOT EXISTS blood_request_items (
    request_item_id INTEGER PRIMARY KEY AUTOINCREMENT,

    request_id INTEGER NOT NULL,

    blood_type TEXT NOT NULL CHECK (
        blood_type IN (
            'A+', 'A-', 'B+', 'B-',
            'AB+', 'AB-', 'O+', 'O-'
        )
    ),

    quantity INTEGER NOT NULL CHECK (quantity > 0),

    FOREIGN KEY (request_id)
        REFERENCES blood_requests(request_id)
        ON DELETE CASCADE
);


CREATE TABLE IF NOT EXISTS blood_request_units (
    request_id INTEGER NOT NULL,
    unit_id INTEGER NOT NULL,

    assigned_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (request_id, unit_id),

    FOREIGN KEY (request_id)
        REFERENCES blood_requests(request_id)
        ON DELETE CASCADE,

    FOREIGN KEY (unit_id)
        REFERENCES blood_units(unit_id)
);

-- =========================================
-- 8. INDEXES
-- =========================================

CREATE INDEX IF NOT EXISTS idx_donations_donor
ON donations(donor_id);

CREATE INDEX IF NOT EXISTS idx_blood_units_donation
ON blood_units(donation_id);

CREATE INDEX IF NOT EXISTS idx_blood_units_type_status
ON blood_units(blood_type, status);

CREATE INDEX IF NOT EXISTS idx_blood_units_expiration
ON blood_units(expiration_date);

CREATE INDEX IF NOT EXISTS idx_blood_movements_unit
ON blood_unit_movements(unit_id);

CREATE INDEX IF NOT EXISTS idx_blood_requests_status
ON blood_requests(status);

CREATE INDEX IF NOT EXISTS idx_blood_requests_date
ON blood_requests(request_date);

CREATE INDEX IF NOT EXISTS idx_request_items_request
ON blood_request_items(request_id);

CREATE INDEX IF NOT EXISTS idx_request_units_unit
ON blood_request_units(unit_id);

-- =========================================
-- 9. APPLICATION USERS AND SETTINGS
-- =========================================
-- blood_units also gets numero, site, donation_type, issue_date and service.
-- Those columns are added by backend/src/config/db.js so that existing
-- databases are upgraded in place.

CREATE TABLE IF NOT EXISTS users (
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    username TEXT NOT NULL,
    fullname TEXT NOT NULL,
    hashedpassword TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'Infirmier'
        CHECK (role IN ('Admin', 'Infirmier', 'Gestionnaire')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

INSERT OR IGNORE INTO settings (key, value) VALUES ('dureePeremptionJours', '35');
