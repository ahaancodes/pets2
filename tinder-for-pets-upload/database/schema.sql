-- ============================================================================
-- Tinder for Pets - Pet Matching and Adoption System
-- DBMS Project Assignment (Topic 11)
-- MySQL 8.0 Database Creation Script (3NF Normalized Schema)
-- ============================================================================

DROP DATABASE IF EXISTS tinder_for_pets;
CREATE DATABASE tinder_for_pets
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE tinder_for_pets;

-- ----------------------------------------------------------------------------
-- 1. USERS: Adopters / pet seekers and their home/experience preferences
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,
    city VARCHAR(80) NOT NULL,
    state VARCHAR(80) NOT NULL,
    home_type ENUM('Apartment', 'House', 'Farm', 'Other') NOT NULL DEFAULT 'Apartment',
    has_yard BOOLEAN NOT NULL DEFAULT FALSE,
    experience_level ENUM('First-Time', 'Intermediate', 'Experienced') NOT NULL DEFAULT 'First-Time',
    preferred_species ENUM('Dog', 'Cat', 'Rabbit', 'Bird', 'Any') NOT NULL DEFAULT 'Any',
    bio VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. SHELTERS: Pet shelters, rescue organizations, and individual foster owners
-- ----------------------------------------------------------------------------
CREATE TABLE shelters (
    shelter_id INT AUTO_INCREMENT PRIMARY KEY,
    shelter_name VARCHAR(120) NOT NULL,
    owner_type ENUM('Shelter', 'Rescue', 'Foster', 'Individual Owner') NOT NULL DEFAULT 'Shelter',
    contact_name VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,
    city VARCHAR(80) NOT NULL,
    state VARCHAR(80) NOT NULL,
    verified BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. PET_BREEDS: Normalized breed catalog (eliminates transitive dependency
--    breed_id -> species, size_category, temperament, care_level from pets)
-- ----------------------------------------------------------------------------
CREATE TABLE pet_breeds (
    breed_id INT AUTO_INCREMENT PRIMARY KEY,
    species ENUM('Dog', 'Cat', 'Rabbit', 'Bird', 'Other') NOT NULL,
    breed_name VARCHAR(100) NOT NULL,
    size_category ENUM('Small', 'Medium', 'Large') NOT NULL,
    temperament VARCHAR(150) NOT NULL,
    care_level ENUM('Low', 'Moderate', 'High') NOT NULL DEFAULT 'Moderate',
    UNIQUE KEY uq_species_breed (species, breed_name)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 4. PETS: Pets available or previously listed for adoption
-- ----------------------------------------------------------------------------
CREATE TABLE pets (
    pet_id INT AUTO_INCREMENT PRIMARY KEY,
    shelter_id INT NOT NULL,
    breed_id INT NOT NULL,
    pet_name VARCHAR(80) NOT NULL,
    age_months INT NOT NULL,
    gender ENUM('Male', 'Female') NOT NULL,
    color VARCHAR(60) NOT NULL,
    weight_kg DECIMAL(5,2) NOT NULL,
    adoption_fee DECIMAL(8,2) NOT NULL DEFAULT 0.00,
    good_with_kids BOOLEAN NOT NULL DEFAULT TRUE,
    good_with_pets BOOLEAN NOT NULL DEFAULT TRUE,
    status ENUM('Available', 'Pending', 'Adopted') NOT NULL DEFAULT 'Available',
    description VARCHAR(600) NULL,
    photo_url VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pets_shelter FOREIGN KEY (shelter_id)
        REFERENCES shelters(shelter_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_pets_breed FOREIGN KEY (breed_id)
        REFERENCES pet_breeds(breed_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_pet_age CHECK (age_months >= 0 AND age_months <= 360),
    CONSTRAINT chk_pet_weight CHECK (weight_kg > 0),
    CONSTRAINT chk_pet_fee CHECK (adoption_fee >= 0)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 5. PET_MEDICAL_RECORDS: 1-to-1 medical profile for each pet
-- ----------------------------------------------------------------------------
CREATE TABLE pet_medical_records (
    record_id INT AUTO_INCREMENT PRIMARY KEY,
    pet_id INT NOT NULL UNIQUE,
    vaccinated BOOLEAN NOT NULL DEFAULT FALSE,
    neutered_spayed BOOLEAN NOT NULL DEFAULT FALSE,
    microchipped BOOLEAN NOT NULL DEFAULT FALSE,
    last_checkup_date DATE NULL,
    vet_name VARCHAR(100) NULL,
    health_notes VARCHAR(500) NULL,
    special_needs VARCHAR(300) NULL,
    CONSTRAINT fk_medical_pet FOREIGN KEY (pet_id)
        REFERENCES pets(pet_id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 6. SWIPES: Many-to-Many user interactions (Like, SuperLike, Pass) on pets
-- ----------------------------------------------------------------------------
CREATE TABLE swipes (
    swipe_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    pet_id INT NOT NULL,
    action ENUM('Like', 'SuperLike', 'Pass') NOT NULL,
    swiped_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_pet_swipe (user_id, pet_id),
    CONSTRAINT fk_swipes_user FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_swipes_pet FOREIGN KEY (pet_id)
        REFERENCES pets(pet_id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 7. MATCHES: Confirmed matches resulting from Like / SuperLike swipes
-- ----------------------------------------------------------------------------
CREATE TABLE matches (
    match_id INT AUTO_INCREMENT PRIMARY KEY,
    swipe_id INT NOT NULL UNIQUE,
    matched_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    match_status ENUM('Active', 'Application Submitted', 'Adopted', 'Archived') NOT NULL DEFAULT 'Active',
    shelter_notes VARCHAR(400) NULL,
    CONSTRAINT fk_matches_swipe FOREIGN KEY (swipe_id)
        REFERENCES swipes(swipe_id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 8. ADOPTION_APPLICATIONS: Formal adoption requests for a matched pet
-- ----------------------------------------------------------------------------
CREATE TABLE adoption_applications (
    application_id INT AUTO_INCREMENT PRIMARY KEY,
    match_id INT NOT NULL,
    application_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    living_situation_notes VARCHAR(400) NOT NULL,
    reason_for_adoption VARCHAR(500) NOT NULL,
    approval_status ENUM('Pending', 'Under Review', 'Approved', 'Rejected', 'Withdrawn') NOT NULL DEFAULT 'Pending',
    reviewed_at TIMESTAMP NULL,
    reviewer_notes VARCHAR(400) NULL,
    CONSTRAINT fk_app_match FOREIGN KEY (match_id)
        REFERENCES matches(match_id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 9. ADOPTIONS: Completed adoption transactions and signed contracts
-- ----------------------------------------------------------------------------
CREATE TABLE adoptions (
    adoption_id INT AUTO_INCREMENT PRIMARY KEY,
    application_id INT NOT NULL UNIQUE,
    adoption_date DATE NOT NULL,
    final_fee_paid DECIMAL(8,2) NOT NULL DEFAULT 0.00,
    contract_signed BOOLEAN NOT NULL DEFAULT TRUE,
    follow_up_date DATE NULL,
    CONSTRAINT fk_adoptions_application FOREIGN KEY (application_id)
        REFERENCES adoption_applications(application_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_final_fee CHECK (final_fee_paid >= 0)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 10. REVIEWS: Adopter feedback and ratings after completed adoptions
-- ----------------------------------------------------------------------------
CREATE TABLE reviews (
    review_id INT AUTO_INCREMENT PRIMARY KEY,
    adoption_id INT NOT NULL UNIQUE,
    rating TINYINT NOT NULL,
    review_title VARCHAR(120) NOT NULL,
    review_comment VARCHAR(600) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_reviews_adoption FOREIGN KEY (adoption_id)
        REFERENCES adoptions(adoption_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chk_review_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB;

-- Helpful indexes for common queries and filters
CREATE INDEX idx_pets_status ON pets(status);
CREATE INDEX idx_pets_shelter ON pets(shelter_id);
CREATE INDEX idx_pets_breed ON pets(breed_id);
CREATE INDEX idx_swipes_user_action ON swipes(user_id, action);
CREATE INDEX idx_app_status ON adoption_applications(approval_status);
