-- ============================================================================
-- Tinder for Pets - 22 Meaningful SQL Queries & Transaction Demonstration
-- DBMS Project Assignment (Part B - Section 4)
-- ============================================================================

USE tinder_for_pets;

-- ----------------------------------------------------------------------------
-- Q1. Basic SELECT: List all registered adopters and their preferred species
-- ----------------------------------------------------------------------------
SELECT user_id, full_name, city, state, home_type, experience_level, preferred_species
FROM users;

-- ----------------------------------------------------------------------------
-- Q2. WHERE & ORDER BY: Find all Available pets sorted by lowest adoption fee
-- ----------------------------------------------------------------------------
SELECT pet_id, pet_name, age_months, gender, adoption_fee, status
FROM pets
WHERE status = 'Available'
ORDER BY adoption_fee ASC, age_months ASC;

-- ----------------------------------------------------------------------------
-- Q3. DISTINCT: List all unique cities where verified shelters operate
-- ----------------------------------------------------------------------------
SELECT DISTINCT city, state
FROM shelters
WHERE verified = TRUE
ORDER BY city;

-- ----------------------------------------------------------------------------
-- Q4. Aggregate Functions (COUNT, AVG, MIN, MAX, SUM): Adoption fee statistics
-- ----------------------------------------------------------------------------
SELECT
    COUNT(*) AS total_pets,
    ROUND(AVG(adoption_fee), 2) AS avg_fee,
    MIN(adoption_fee) AS min_fee,
    MAX(adoption_fee) AS max_fee,
    SUM(CASE WHEN status = 'Available' THEN 1 ELSE 0 END) AS available_pets
FROM pets;

-- ----------------------------------------------------------------------------
-- Q5. INNER JOIN (3 Tables): View all Available pets with breed & shelter info
-- ----------------------------------------------------------------------------
SELECT
    p.pet_id,
    p.pet_name,
    pb.species,
    pb.breed_name,
    pb.size_category,
    p.age_months,
    p.adoption_fee,
    s.shelter_name,
    s.city
FROM pets p
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
INNER JOIN shelters s ON p.shelter_id = s.shelter_id
WHERE p.status = 'Available'
ORDER BY p.pet_id;

-- ----------------------------------------------------------------------------
-- Q6. INNER JOIN (1:1 Medical Records): Pets that are vaccinated & microchipped
-- ----------------------------------------------------------------------------
SELECT
    p.pet_name,
    pb.species,
    pm.vaccinated,
    pm.neutered_spayed,
    pm.microchipped,
    pm.last_checkup_date,
    pm.vet_name
FROM pets p
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
INNER JOIN pet_medical_records pm ON p.pet_id = pm.pet_id
WHERE pm.vaccinated = TRUE AND pm.microchipped = TRUE
ORDER BY pm.last_checkup_date DESC;

-- ----------------------------------------------------------------------------
-- Q7. GROUP BY & HAVING: Count pets per shelter (only shelters with >= 2 pets)
-- ----------------------------------------------------------------------------
SELECT
    s.shelter_name,
    s.city,
    COUNT(p.pet_id) AS pet_count,
    ROUND(AVG(p.adoption_fee), 2) AS avg_shelter_fee
FROM shelters s
INNER JOIN pets p ON s.shelter_id = p.shelter_id
GROUP BY s.shelter_id, s.shelter_name, s.city
HAVING COUNT(p.pet_id) >= 2
ORDER BY pet_count DESC;

-- ----------------------------------------------------------------------------
-- Q8. GROUP BY & SUM: Total swipes breakdown (Like, SuperLike, Pass) per pet
-- ----------------------------------------------------------------------------
SELECT
    p.pet_name,
    pb.species,
    COUNT(sw.swipe_id) AS total_swipes,
    SUM(CASE WHEN sw.action IN ('Like', 'SuperLike') THEN 1 ELSE 0 END) AS positive_swipes,
    SUM(CASE WHEN sw.action = 'Pass' THEN 1 ELSE 0 END) AS pass_swipes
FROM pets p
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
LEFT JOIN swipes sw ON p.pet_id = sw.pet_id
GROUP BY p.pet_id, p.pet_name, pb.species
ORDER BY positive_swipes DESC, total_swipes DESC;

-- ----------------------------------------------------------------------------
-- Q9. LEFT JOIN: Find pets that have NEVER been swiped on yet
-- ----------------------------------------------------------------------------
SELECT
    p.pet_id,
    p.pet_name,
    pb.species,
    pb.breed_name,
    p.status
FROM pets p
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
LEFT JOIN swipes sw ON p.pet_id = sw.pet_id
WHERE sw.swipe_id IS NULL;

-- ----------------------------------------------------------------------------
-- Q10. Multi-Table JOIN (4 Tables): All active matches with user & pet details
-- ----------------------------------------------------------------------------
SELECT
    m.match_id,
    u.full_name AS adopter_name,
    u.city AS adopter_city,
    p.pet_name,
    pb.species,
    sw.action AS swipe_type,
    m.match_status,
    m.matched_at
FROM matches m
INNER JOIN swipes sw ON m.swipe_id = sw.swipe_id
INNER JOIN users u ON sw.user_id = u.user_id
INNER JOIN pets p ON sw.pet_id = p.pet_id
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
ORDER BY m.matched_at DESC;

-- ----------------------------------------------------------------------------
-- Q11. Multi-Table JOIN (6 Tables): Full Adoption Pipeline Report
-- ----------------------------------------------------------------------------
SELECT
    aa.application_id,
    u.full_name AS applicant,
    p.pet_name,
    pb.breed_name,
    s.shelter_name,
    aa.approval_status,
    aa.application_date,
    ad.adoption_date,
    ad.final_fee_paid
FROM adoption_applications aa
INNER JOIN matches m ON aa.match_id = m.match_id
INNER JOIN swipes sw ON m.swipe_id = sw.swipe_id
INNER JOIN users u ON sw.user_id = u.user_id
INNER JOIN pets p ON sw.pet_id = p.pet_id
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
INNER JOIN shelters s ON p.shelter_id = s.shelter_id
LEFT JOIN adoptions ad ON aa.application_id = ad.application_id
ORDER BY aa.application_date DESC;

-- ----------------------------------------------------------------------------
-- Q12. GROUP BY & AVG: Average shelter rating and total reviews
-- ----------------------------------------------------------------------------
SELECT
    s.shelter_name,
    COUNT(r.review_id) AS review_count,
    ROUND(AVG(r.rating), 2) AS avg_rating,
    SUM(ad.final_fee_paid) AS total_adoption_revenue
FROM shelters s
INNER JOIN pets p ON s.shelter_id = p.shelter_id
INNER JOIN swipes sw ON p.pet_id = sw.pet_id
INNER JOIN matches m ON sw.swipe_id = m.swipe_id
INNER JOIN adoption_applications aa ON m.match_id = aa.match_id
INNER JOIN adoptions ad ON aa.application_id = ad.application_id
LEFT JOIN reviews r ON ad.adoption_id = r.adoption_id
GROUP BY s.shelter_id, s.shelter_name
ORDER BY avg_rating DESC;

-- ----------------------------------------------------------------------------
-- Q13. Scalar Subquery: Pets with adoption fee higher than the overall average
-- ----------------------------------------------------------------------------
SELECT
    p.pet_id,
    p.pet_name,
    pb.species,
    p.adoption_fee
FROM pets p
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
WHERE p.adoption_fee > (SELECT AVG(adoption_fee) FROM pets)
ORDER BY p.adoption_fee DESC;

-- ----------------------------------------------------------------------------
-- Q14. IN Subquery: Users who have submitted at least one adoption application
-- ----------------------------------------------------------------------------
SELECT user_id, full_name, email, city
FROM users
WHERE user_id IN (
    SELECT DISTINCT sw.user_id
    FROM swipes sw
    INNER JOIN matches m ON sw.swipe_id = m.swipe_id
    INNER JOIN adoption_applications aa ON m.match_id = aa.match_id
);

-- ----------------------------------------------------------------------------
-- Q15. NOT EXISTS Subquery: Available pets with NO pending/submitted applications
-- ----------------------------------------------------------------------------
SELECT
    p.pet_id,
    p.pet_name,
    pb.species,
    pb.breed_name,
    p.adoption_fee
FROM pets p
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
WHERE p.status = 'Available'
  AND NOT EXISTS (
      SELECT 1
      FROM swipes sw
      INNER JOIN matches m ON sw.swipe_id = m.swipe_id
      INNER JOIN adoption_applications aa ON m.match_id = aa.match_id
      WHERE sw.pet_id = p.pet_id
        AND aa.approval_status IN ('Pending', 'Under Review', 'Approved')
  );

-- ----------------------------------------------------------------------------
-- Q16. Correlated Subquery: Each user's total likes vs total passes
-- ----------------------------------------------------------------------------
SELECT
    u.user_id,
    u.full_name,
    (SELECT COUNT(*) FROM swipes s1 WHERE s1.user_id = u.user_id AND s1.action IN ('Like', 'SuperLike')) AS total_likes,
    (SELECT COUNT(*) FROM swipes s2 WHERE s2.user_id = u.user_id AND s2.action = 'Pass') AS total_passes
FROM users u
ORDER BY total_likes DESC;

-- ----------------------------------------------------------------------------
-- Q17. Species Popularity Report (GROUP BY + HAVING)
-- ----------------------------------------------------------------------------
SELECT
    pb.species,
    COUNT(DISTINCT p.pet_id) AS listed_pets,
    COUNT(sw.swipe_id) AS total_swipes,
    SUM(CASE WHEN sw.action = 'SuperLike' THEN 1 ELSE 0 END) AS superlikes
FROM pet_breeds pb
INNER JOIN pets p ON pb.breed_id = p.breed_id
LEFT JOIN swipes sw ON p.pet_id = sw.pet_id
GROUP BY pb.species
HAVING COUNT(DISTINCT p.pet_id) >= 1
ORDER BY total_swipes DESC;

-- ----------------------------------------------------------------------------
-- Q18. Pets with Special Needs or Unneutered Status (Operational Care Query)
-- ----------------------------------------------------------------------------
SELECT
    p.pet_id,
    p.pet_name,
    pb.species,
    pm.neutered_spayed,
    pm.special_needs,
    pm.health_notes
FROM pets p
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
INNER JOIN pet_medical_records pm ON p.pet_id = pm.pet_id
WHERE pm.special_needs IS NOT NULL OR pm.neutered_spayed = FALSE;

-- ----------------------------------------------------------------------------
-- Q19. Completed Adoptions History with Reviewer Feedback
-- ----------------------------------------------------------------------------
SELECT
    ad.adoption_id,
    ad.adoption_date,
    u.full_name AS adopter_name,
    p.pet_name,
    pb.breed_name,
    s.shelter_name,
    ad.final_fee_paid,
    r.rating,
    r.review_title
FROM adoptions ad
INNER JOIN adoption_applications aa ON ad.application_id = aa.application_id
INNER JOIN matches m ON aa.match_id = m.match_id
INNER JOIN swipes sw ON m.swipe_id = sw.swipe_id
INNER JOIN users u ON sw.user_id = u.user_id
INNER JOIN pets p ON sw.pet_id = p.pet_id
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
INNER JOIN shelters s ON p.shelter_id = s.shelter_id
LEFT JOIN reviews r ON ad.adoption_id = r.adoption_id
ORDER BY ad.adoption_date DESC;

-- ----------------------------------------------------------------------------
-- Q20. UPDATE Operation: Update medical checkup date and notes for a pet
-- ----------------------------------------------------------------------------
UPDATE pet_medical_records
SET last_checkup_date = '2026-12-01',
    neutered_spayed = TRUE,
    health_notes = 'Completed follow-up spay surgery and booster check.'
WHERE pet_id = 14;

-- ----------------------------------------------------------------------------
-- Q21. DELETE Operation: Remove withdrawn or old Pass swipes (cleanup example)
-- ----------------------------------------------------------------------------
DELETE FROM swipes
WHERE action = 'Pass'
  AND user_id = 8
  AND pet_id = 12;

-- ----------------------------------------------------------------------------
-- Q22. MEANINGFUL TRANSACTION: Atomically Approve & Complete an Adoption
-- Demonstrates ACID properties (atomicity & consistency across 4 tables)
-- Scenario: Approve application_id = 2 (Rohan Mehta adopting Oreo, pet_id = 3)
-- ----------------------------------------------------------------------------
START TRANSACTION;

-- Step 1: Approve the adoption application
UPDATE adoption_applications
SET approval_status = 'Approved',
    reviewed_at = NOW(),
    reviewer_notes = 'Home check passed; finalized adoption.'
WHERE application_id = 2
  AND approval_status IN ('Pending', 'Under Review');

-- Step 2: Record the completed adoption
INSERT INTO adoptions (application_id, adoption_date, final_fee_paid, contract_signed, follow_up_date)
VALUES (2, CURDATE(), 1800.00, TRUE, DATE_ADD(CURDATE(), INTERVAL 30 DAY));

-- Step 3: Mark the pet as Adopted so no other user can adopt it
UPDATE pets
SET status = 'Adopted'
WHERE pet_id = 3;

-- Step 4: Mark the match as Adopted
UPDATE matches m
INNER JOIN adoption_applications aa ON m.match_id = aa.match_id
SET m.match_status = 'Adopted'
WHERE aa.application_id = 2;

COMMIT;
