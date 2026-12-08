# Tinder for Pets — Pet Matching and Adoption System (DBMS Documentation)

## 1. Project Description & Objectives

**PawMatch (Tinder for Pets)** is a relational database management system designed to streamline pet discovery, matching, adoption applications, medical tracking, and post-adoption reviews.

### Objectives
- Model adopters (`users`), shelters/owners (`shelters`), normalized breed metadata (`pet_breeds`), pets (`pets`), and 1-to-1 medical profiles (`pet_medical_records`).
- Track many-to-many swipe interactions (`swipes`: `Like`, `SuperLike`, `Pass`), confirmed matches (`matches`), adoption applications (`adoption_applications`), completed adoptions (`adoptions`), and shelter reviews (`reviews`).
- Enforce referential integrity, domain constraints (`ENUM`, `CHECK`, `UNIQUE`, `NOT NULL`), and ACID transactions in MySQL 8.0.
- Provide a clean Node.js + Express web application connected directly to MySQL for CRUD operations, swiping, transaction-backed approvals, and live SQL query execution.

---

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o{ SWIPES : performs
    PETS ||--o{ SWIPES : receives
    SHELTERS ||--o{ PETS : lists
    PET_BREEDS ||--o{ PETS : classifies
    PETS ||--|| PET_MEDICAL_RECORDS : has
    SWIPES ||--o| MATCHES : produces
    MATCHES ||--o{ ADOPTION_APPLICATIONS : generates
    ADOPTION_APPLICATIONS ||--o| ADOPTIONS : completes
    ADOPTIONS ||--o| REVIEWS : receives

    USERS {
        int user_id PK
        varchar full_name
        varchar email UK
        varchar phone
        varchar city
        varchar state
        enum home_type
        boolean has_yard
        enum experience_level
        enum preferred_species
    }
    SHELTERS {
        int shelter_id PK
        varchar shelter_name
        enum owner_type
        varchar contact_name
        varchar email UK
        varchar phone
        varchar city
        varchar state
        boolean verified
    }
    PET_BREEDS {
        int breed_id PK
        enum species
        varchar breed_name
        enum size_category
        varchar temperament
        enum care_level
    }
    PETS {
        int pet_id PK
        int shelter_id FK
        int breed_id FK
        varchar pet_name
        int age_months
        enum gender
        varchar color
        decimal weight_kg
        decimal adoption_fee
        enum status
    }
    PET_MEDICAL_RECORDS {
        int record_id PK
        int pet_id FK_UK
        boolean vaccinated
        boolean neutered_spayed
        boolean microchipped
        date last_checkup_date
        varchar vet_name
        varchar health_notes
        varchar special_needs
    }
    SWIPES {
        int swipe_id PK
        int user_id FK
        int pet_id FK
        enum action
        timestamp swiped_at
    }
    MATCHES {
        int match_id PK
        int swipe_id FK_UK
        timestamp matched_at
        enum match_status
        varchar shelter_notes
    }
    ADOPTION_APPLICATIONS {
        int application_id PK
        int match_id FK
        timestamp application_date
        varchar living_situation_notes
        varchar reason_for_adoption
        enum approval_status
        timestamp reviewed_at
    }
    ADOPTIONS {
        int adoption_id PK
        int application_id FK_UK
        date adoption_date
        decimal final_fee_paid
        boolean contract_signed
        date follow_up_date
    }
    REVIEWS {
        int review_id PK
        int adoption_id FK_UK
        tinyint rating
        varchar review_title
        varchar review_comment
    }
```

### Generating the `.mwb` ER Diagram in MySQL Workbench
1. Execute `database/schema.sql` and `database/seed.sql` in MySQL Workbench.
2. Go to **Database → Reverse Engineer...** (`Ctrl+R`).
3. Connect to your MySQL 8.0 instance and select the `tinder_for_pets` schema.
4. Click through **Execute → Finish** to generate the full EER diagram with all 10 tables and foreign-key relationships, then save as `TinderForPets_ER.mwb`.

---

## 3. Relationships & Cardinality Justification

| Relationship | Cardinality | Implementation |
|---|---|---|
| `shelters` → `pets` | **1 : N** | A shelter lists many pets; each pet belongs to one shelter (`pets.shelter_id`). |
| `pet_breeds` → `pets` | **1 : N** | A breed classifies many pets (`pets.breed_id`). |
| `pets` ↔ `pet_medical_records` | **1 : 1** | `pet_medical_records.pet_id` is both `UNIQUE` and `FOREIGN KEY`, ensuring one dedicated medical profile per pet. |
| `users` ↔ `pets` (via `swipes`) | **M : N** | Users swipe on multiple pets; pets receive swipes from multiple users. `UNIQUE(user_id, pet_id)` prevents duplicate swipes. |
| `swipes` ↔ `matches` | **1 : 0..1** | Only `Like` or `SuperLike` swipes produce a match (`matches.swipe_id` is `UNIQUE`). |
| `matches` → `adoption_applications` | **1 : N** | A match can generate an adoption application (or re-application if needed). |
| `adoption_applications` ↔ `adoptions` | **1 : 0..1** | Only an approved application results in one completed adoption (`adoptions.application_id` is `UNIQUE`). |
| `adoptions` ↔ `reviews` | **1 : 0..1** | Each completed adoption can have one adopter review (`reviews.adoption_id` is `UNIQUE`). |

---

## 4. Normalization up to Third Normal Form (3NF)

### 1NF (First Normal Form)
- Every table has an atomic primary key (`*_id`) and no repeating groups or multi-valued attributes.
- Instead of storing a list of liked pet IDs inside `users`, swipes are stored atomically in `swipes(swipe_id, user_id, pet_id, action)`.

### 2NF (Second Normal Form)
- All tables use single-column surrogate primary keys (`AUTO_INCREMENT`), and candidate composite keys such as `(user_id, pet_id)` in `swipes` have all non-key attributes (`action`, `swiped_at`) fully functionally dependent on the whole key.

### 3NF (Third Normal Form)
No non-key attribute transitively depends on the primary key:
- **`pet_breeds` separation**: If `species`, `size_category`, `temperament`, and `care_level` were stored inside `pets`, then `pet_id -> breed_name -> {species, size_category, temperament, care_level}` would violate 3NF. Separating `pet_breeds` eliminates this transitive dependency and prevents update anomalies.
- **`shelters` separation**: Shelter contact details depend on `shelter_id`, not `pet_id`.
- **`matches` vs `swipes` separation**: `matched_at` and `match_status` only apply to matched swipes; separating `matches` avoids NULL-heavy columns on `Pass` swipes and removes `swipe_id -> match_status` clutter.
- **`adoptions` vs `adoption_applications` separation**: `adoption_date`, `final_fee_paid`, and `follow_up_date` depend on a completed adoption rather than a pending/rejected application.
- **`adoption_applications` references `match_id`**: `user_id` and `pet_id` are NOT duplicated inside `adoption_applications` or `adoptions`, because `match_id -> swipe_id -> (user_id, pet_id)` already determines them cleanly without redundant columns.

### Functional Dependencies Summary
- `users`: `user_id -> full_name, email, phone, city, state, home_type, has_yard, experience_level, preferred_species, bio, created_at`
- `shelters`: `shelter_id -> shelter_name, owner_type, contact_name, email, phone, city, state, verified, created_at`
- `pet_breeds`: `breed_id -> species, breed_name, size_category, temperament, care_level`
- `pets`: `pet_id -> shelter_id, breed_id, pet_name, age_months, gender, color, weight_kg, adoption_fee, good_with_kids, good_with_pets, status, description, photo_url, created_at`
- `pet_medical_records`: `record_id -> pet_id, vaccinated, neutered_spayed, microchipped, last_checkup_date, vet_name, health_notes, special_needs` (and `pet_id -> record_id`)
- `swipes`: `swipe_id -> user_id, pet_id, action, swiped_at`; `(user_id, pet_id) -> swipe_id, action, swiped_at`
- `matches`: `match_id -> swipe_id, matched_at, match_status, shelter_notes`
- `adoption_applications`: `application_id -> match_id, application_date, living_situation_notes, reason_for_adoption, approval_status, reviewed_at, reviewer_notes`
- `adoptions`: `adoption_id -> application_id, adoption_date, final_fee_paid, contract_signed, follow_up_date`
- `reviews`: `review_id -> adoption_id, rating, review_title, review_comment, created_at`

---

## 5. SQL Scripts Included
- `database/schema.sql`: Complete MySQL 8.0 DDL with 10 3NF tables, foreign keys, `CHECK` constraints, `UNIQUE` constraints, and indexes.
- `database/seed.sql`: Realistic sample data across all 10 tables.
- `database/queries.sql`: 22 queries covering `SELECT`, `WHERE`, `ORDER BY`, `DISTINCT`, `COUNT/AVG/MIN/MAX/SUM`, `GROUP BY`, `HAVING`, `INNER JOIN`, `LEFT JOIN`, multi-table joins, scalar/IN/`NOT EXISTS`/correlated subqueries, `UPDATE`, `DELETE`, and an ACID `START TRANSACTION ... COMMIT` workflow.
