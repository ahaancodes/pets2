-- ============================================================================
-- Tinder for Pets - SQLite Embedded Schema (3NF Normalized, 10 Tables)
-- Used automatically on Render / local when no external MySQL is configured.
-- ============================================================================

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    home_type TEXT NOT NULL DEFAULT 'Apartment' CHECK (home_type IN ('Apartment', 'House', 'Farm', 'Other')),
    has_yard INTEGER NOT NULL DEFAULT 0,
    experience_level TEXT NOT NULL DEFAULT 'First-Time' CHECK (experience_level IN ('First-Time', 'Intermediate', 'Experienced')),
    preferred_species TEXT NOT NULL DEFAULT 'Any' CHECK (preferred_species IN ('Dog', 'Cat', 'Rabbit', 'Bird', 'Any')),
    bio TEXT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS shelters (
    shelter_id INTEGER PRIMARY KEY AUTOINCREMENT,
    shelter_name TEXT NOT NULL,
    owner_type TEXT NOT NULL DEFAULT 'Shelter' CHECK (owner_type IN ('Shelter', 'Rescue', 'Foster', 'Individual Owner')),
    contact_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    verified INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pet_breeds (
    breed_id INTEGER PRIMARY KEY AUTOINCREMENT,
    species TEXT NOT NULL CHECK (species IN ('Dog', 'Cat', 'Rabbit', 'Bird', 'Other')),
    breed_name TEXT NOT NULL,
    size_category TEXT NOT NULL CHECK (size_category IN ('Small', 'Medium', 'Large')),
    temperament TEXT NOT NULL,
    care_level TEXT NOT NULL DEFAULT 'Moderate' CHECK (care_level IN ('Low', 'Moderate', 'High')),
    UNIQUE (species, breed_name)
);

CREATE TABLE IF NOT EXISTS pets (
    pet_id INTEGER PRIMARY KEY AUTOINCREMENT,
    shelter_id INTEGER NOT NULL,
    breed_id INTEGER NOT NULL,
    pet_name TEXT NOT NULL,
    age_months INTEGER NOT NULL CHECK (age_months >= 0 AND age_months <= 360),
    gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female')),
    color TEXT NOT NULL,
    weight_kg REAL NOT NULL CHECK (weight_kg > 0),
    adoption_fee REAL NOT NULL DEFAULT 0.00 CHECK (adoption_fee >= 0),
    good_with_kids INTEGER NOT NULL DEFAULT 1,
    good_with_pets INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'Available' CHECK (status IN ('Available', 'Pending', 'Adopted')),
    description TEXT NULL,
    photo_url TEXT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (shelter_id) REFERENCES shelters(shelter_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    FOREIGN KEY (breed_id) REFERENCES pet_breeds(breed_id) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS pet_medical_records (
    record_id INTEGER PRIMARY KEY AUTOINCREMENT,
    pet_id INTEGER NOT NULL UNIQUE,
    vaccinated INTEGER NOT NULL DEFAULT 0,
    neutered_spayed INTEGER NOT NULL DEFAULT 0,
    microchipped INTEGER NOT NULL DEFAULT 0,
    last_checkup_date TEXT NULL,
    vet_name TEXT NULL,
    health_notes TEXT NULL,
    special_needs TEXT NULL,
    FOREIGN KEY (pet_id) REFERENCES pets(pet_id) ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS swipes (
    swipe_id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    pet_id INTEGER NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('Like', 'SuperLike', 'Pass')),
    swiped_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, pet_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE CASCADE,
    FOREIGN KEY (pet_id) REFERENCES pets(pet_id) ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS matches (
    match_id INTEGER PRIMARY KEY AUTOINCREMENT,
    swipe_id INTEGER NOT NULL UNIQUE,
    matched_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    match_status TEXT NOT NULL DEFAULT 'Active' CHECK (match_status IN ('Active', 'Application Submitted', 'Adopted', 'Archived')),
    shelter_notes TEXT NULL,
    FOREIGN KEY (swipe_id) REFERENCES swipes(swipe_id) ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS adoption_applications (
    application_id INTEGER PRIMARY KEY AUTOINCREMENT,
    match_id INTEGER NOT NULL,
    application_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    living_situation_notes TEXT NOT NULL,
    reason_for_adoption TEXT NOT NULL,
    approval_status TEXT NOT NULL DEFAULT 'Pending' CHECK (approval_status IN ('Pending', 'Under Review', 'Approved', 'Rejected', 'Withdrawn')),
    reviewed_at TEXT NULL,
    reviewer_notes TEXT NULL,
    FOREIGN KEY (match_id) REFERENCES matches(match_id) ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS adoptions (
    adoption_id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER NOT NULL UNIQUE,
    adoption_date TEXT NOT NULL,
    final_fee_paid REAL NOT NULL DEFAULT 0.00 CHECK (final_fee_paid >= 0),
    contract_signed INTEGER NOT NULL DEFAULT 1,
    follow_up_date TEXT NULL,
    FOREIGN KEY (application_id) REFERENCES adoption_applications(application_id) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS reviews (
    review_id INTEGER PRIMARY KEY AUTOINCREMENT,
    adoption_id INTEGER NOT NULL UNIQUE,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    review_title TEXT NOT NULL,
    review_comment TEXT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (adoption_id) REFERENCES adoptions(adoption_id) ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_pets_status ON pets(status);
CREATE INDEX IF NOT EXISTS idx_pets_shelter ON pets(shelter_id);
CREATE INDEX IF NOT EXISTS idx_pets_breed ON pets(breed_id);
CREATE INDEX IF NOT EXISTS idx_swipes_user_action ON swipes(user_id, action);
CREATE INDEX IF NOT EXISTS idx_app_status ON adoption_applications(approval_status);
