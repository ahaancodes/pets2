-- ============================================================================
-- Tinder for Pets - Sample Seed Data
-- ============================================================================

USE tinder_for_pets;

-- 1. USERS (8 sample adopters)
INSERT INTO users (full_name, email, phone, city, state, home_type, has_yard, experience_level, preferred_species, bio) VALUES
('Aarav Sharma', 'aarav.sharma@example.com', '9876543210', 'Bengaluru', 'Karnataka', 'Apartment', FALSE, 'First-Time', 'Cat', 'Software engineer working hybrid; looking for a calm indoor cat.'),
('Priya Nair', 'priya.nair@example.com', '9876501234', 'Kochi', 'Kerala', 'House', TRUE, 'Experienced', 'Dog', 'Runner and dog lover with a fenced backyard.'),
('Rohan Mehta', 'rohan.mehta@example.com', '9820112233', 'Mumbai', 'Maharashtra', 'Apartment', FALSE, 'Intermediate', 'Dog', 'Looking for a friendly small-to-medium dog for weekend walks.'),
('Ananya Verma', 'ananya.verma@example.com', '9811223344', 'Delhi', 'Delhi', 'House', TRUE, 'Experienced', 'Any', 'Passionate about rescuing senior and special-needs pets.'),
('Kabir Patel', 'kabir.patel@example.com', '9898123456', 'Ahmedabad', 'Gujarat', 'House', TRUE, 'First-Time', 'Rabbit', 'Quiet home environment, excited to adopt a pair or gentle rabbit.'),
('Meera Krishnan', 'meera.k@example.com', '9840556677', 'Chennai', 'Tamil Nadu', 'Apartment', FALSE, 'Intermediate', 'Cat', 'Bookstore owner wanting a playful feline companion.'),
('Vikram Rao', 'vikram.rao@example.com', '9900112244', 'Hyderabad', 'Telangana', 'Farm', TRUE, 'Experienced', 'Dog', 'Large open property ideal for active working breeds.'),
('Sneha Kulkarni', 'sneha.k@example.com', '9765432198', 'Pune', 'Maharashtra', 'House', TRUE, 'Intermediate', 'Any', 'Family home with older kids ready to welcome a new pet.');

-- 2. SHELTERS (5 sample shelters & rescues)
INSERT INTO shelters (shelter_name, owner_type, contact_name, email, phone, city, state, verified) VALUES
('Paws & Whiskers Haven', 'Shelter', 'Neha Kapoor', 'contact@pawswhiskers.org', '080-22334455', 'Bengaluru', 'Karnataka', TRUE),
('Happy Tails Rescue', 'Rescue', 'Arjun Menon', 'hello@happytails.org', '022-44556677', 'Mumbai', 'Maharashtra', TRUE),
('Second Chance Animal Care', 'Shelter', 'Dr. Kavita Iyer', 'care@secondchance.org', '044-33445566', 'Chennai', 'Tamil Nadu', TRUE),
('Green Meadows Foster Home', 'Foster', 'Suresh Deshmukh', 'suresh@greenmeadows.in', '020-55667788', 'Pune', 'Maharashtra', TRUE),
('Deccan Pet Sanctuary', 'Individual Owner', 'Farhan Ali', 'farhan@deccanpets.in', '040-66778899', 'Hyderabad', 'Telangana', FALSE);

-- 3. PET_BREEDS (12 normalized breeds)
INSERT INTO pet_breeds (species, breed_name, size_category, temperament, care_level) VALUES
('Dog', 'Golden Retriever', 'Large', 'Friendly, Gentle, Intelligent', 'Moderate'),
('Dog', 'Beagle', 'Medium', 'Curious, Merry, Energetic', 'Moderate'),
('Dog', 'Indian Pariah', 'Medium', 'Loyal, Alert, Adaptable', 'Low'),
('Dog', 'Pug', 'Small', 'Affectionate, Playful, Charming', 'Low'),
('Dog', 'Border Collie', 'Medium', 'Highly Active, Smart, Driven', 'High'),
('Cat', 'Domestic Shorthair', 'Small', 'Independent, Affectionate, Curious', 'Low'),
('Cat', 'Persian', 'Small', 'Calm, Gentle, Quiet', 'High'),
('Cat', 'Siamese', 'Small', 'Vocal, Social, Clever', 'Moderate'),
('Cat', 'Maine Coon', 'Large', 'Gentle Giant, Friendly, Sociable', 'Moderate'),
('Rabbit', 'Holland Lop', 'Small', 'Docile, Sweet, Social', 'Moderate'),
('Bird', 'Cockatiel', 'Small', 'Whistling, Social, Gentle', 'Low'),
('Dog', 'Labrador Retriever', 'Large', 'Outgoing, Even-Tempered, Eager', 'Moderate');

-- 4. PETS (14 sample pets)
INSERT INTO pets (shelter_id, breed_id, pet_name, age_months, gender, color, weight_kg, adoption_fee, good_with_kids, good_with_pets, status, description) VALUES
(1, 1, 'Bruno', 18, 'Male', 'Golden', 28.50, 2500.00, TRUE, TRUE, 'Available', 'Sunny-natured Golden Retriever who loves fetch and belly rubs.'),
(1, 6, 'Mochi', 10, 'Female', 'Calico', 3.80, 1200.00, TRUE, TRUE, 'Available', 'Sweet indoor calico cat who purrs the moment you pick her up.'),
(2, 2, 'Oreo', 24, 'Male', 'Tricolor', 11.40, 1800.00, TRUE, TRUE, 'Pending', 'Cheerful Beagle who loves sniffing trails and treats.'),
(2, 4, 'Pip', 36, 'Male', 'Fawn', 7.20, 2000.00, TRUE, FALSE, 'Adopted', 'Couch-potato Pug who prefers being the only pet in the house.'),
(3, 3, 'Tara', 14, 'Female', 'Light Brown', 16.00, 500.00, TRUE, TRUE, 'Available', 'Resilient and affectionate Indian Pariah, fully leash-trained.'),
(3, 7, 'Snowball', 30, 'Female', 'White', 4.50, 3000.00, FALSE, TRUE, 'Available', 'Fluffy Persian cat seeking a quiet, air-conditioned home.'),
(4, 10, 'Clover', 8, 'Female', 'Cream & White', 1.75, 900.00, TRUE, TRUE, 'Available', 'Gentle Holland Lop bunny who loves leafy greens and gentle pats.'),
(4, 5, 'Bolt', 20, 'Male', 'Black & White', 19.30, 2200.00, TRUE, TRUE, 'Available', 'Energetic Border Collie looking for an active owner with yard space.'),
(5, 12, 'Max', 42, 'Male', 'Chocolate', 31.00, 1500.00, TRUE, TRUE, 'Adopted', 'Gentle Chocolate Lab who already knows basic obedience commands.'),
(1, 8, 'Luna', 12, 'Female', 'Seal Point', 3.40, 1800.00, TRUE, TRUE, 'Available', 'Chatty Siamese who follows her humans from room to room.'),
(2, 9, 'Simba', 28, 'Male', 'Ginger Tabby', 7.90, 2800.00, TRUE, TRUE, 'Available', 'Majestic Maine Coon with a laid-back personality.'),
(3, 11, 'Kiwi', 16, 'Male', 'Yellow & Grey', 0.11, 800.00, TRUE, FALSE, 'Available', 'Musical Cockatiel who whistles tunes every morning.'),
(4, 3, 'Rocky', 48, 'Male', 'Brindle', 18.20, 500.00, TRUE, TRUE, 'Adopted', 'Calm senior-leaning buddy adopted by an experienced family.'),
(5, 1, 'Daisy', 9, 'Female', 'Cream', 21.00, 2600.00, TRUE, TRUE, 'Pending', 'Playful young Golden puppy learning basic crate training.');

-- 5. PET_MEDICAL_RECORDS (1-to-1 for every pet)
INSERT INTO pet_medical_records (pet_id, vaccinated, neutered_spayed, microchipped, last_checkup_date, vet_name, health_notes, special_needs) VALUES
(1, TRUE, TRUE, TRUE, '2026-10-15', 'Dr. R. Subramanian', 'All core vaccines up to date. Healthy joints.', NULL),
(2, TRUE, TRUE, TRUE, '2026-11-01', 'Dr. R. Subramanian', 'FVRCP vaccinated, dewormed, clean bill of health.', NULL),
(3, TRUE, TRUE, FALSE, '2026-09-20', 'Dr. S. Kulkarni', 'Healthy weight; regular ear cleaning advised.', NULL),
(4, TRUE, TRUE, TRUE, '2026-08-10', 'Dr. S. Kulkarni', 'Mild brachycephalic breathing; avoid midday heat.', 'Keep cool indoors during summer'),
(5, TRUE, TRUE, TRUE, '2026-11-12', 'Dr. Kavita Iyer', 'Rabies & DHPPi complete. Strong immunity.', NULL),
(6, TRUE, TRUE, FALSE, '2026-10-28', 'Dr. Kavita Iyer', 'Requires daily coat brushing to avoid matting.', 'Daily grooming'),
(7, TRUE, FALSE, FALSE, '2026-11-05', 'Dr. A. Joshi', 'Healthy teeth and digestion.', NULL),
(8, TRUE, TRUE, TRUE, '2026-10-18', 'Dr. A. Joshi', 'High stamina, clean cardiac check.', NULL),
(9, TRUE, TRUE, TRUE, '2026-07-19', 'Dr. M. Reddy', 'Cleared all routine blood panels.', NULL),
(10, TRUE, TRUE, TRUE, '2026-11-18', 'Dr. R. Subramanian', 'Healthy and playful.', NULL),
(11, TRUE, TRUE, TRUE, '2026-10-02', 'Dr. S. Kulkarni', 'Long coat in good condition.', NULL),
(12, TRUE, FALSE, FALSE, '2026-11-09', 'Dr. Kavita Iyer', 'Clean plumage, healthy beak and wings.', NULL),
(13, TRUE, TRUE, TRUE, '2026-06-22', 'Dr. A. Joshi', 'Mild arthritis managed with joint supplements.', 'Joint supplement daily'),
(14, TRUE, FALSE, TRUE, '2026-11-25', 'Dr. M. Reddy', 'Puppy booster series complete; spay scheduled.', NULL);

-- 6. SWIPES (Users swiping on pets)
INSERT INTO swipes (user_id, pet_id, action, swiped_at) VALUES
(1, 2, 'SuperLike', '2026-11-10 10:15:00'),
(1, 10, 'Like', '2026-11-10 10:18:00'),
(1, 6, 'Pass', '2026-11-10 10:20:00'),
(2, 1, 'Like', '2026-11-11 14:00:00'),
(2, 8, 'SuperLike', '2026-11-11 14:05:00'),
(3, 3, 'SuperLike', '2026-11-12 09:30:00'),
(3, 4, 'Like', '2026-08-15 11:00:00'),
(4, 13, 'SuperLike', '2026-07-01 16:40:00'),
(4, 5, 'Like', '2026-11-14 17:10:00'),
(5, 7, 'SuperLike', '2026-11-15 12:00:00'),
(6, 11, 'Like', '2026-11-16 18:20:00'),
(6, 2, 'Like', '2026-11-16 18:25:00'),
(7, 9, 'Like', '2026-08-01 08:45:00'),
(7, 14, 'SuperLike', '2026-11-26 15:10:00'),
(8, 1, 'Like', '2026-11-27 11:30:00'),
(8, 12, 'Pass', '2026-11-27 11:32:00');

-- 7. MATCHES (Confirmed matches from Like/SuperLike swipes)
INSERT INTO matches (swipe_id, matched_at, match_status, shelter_notes) VALUES
(1, '2026-11-10 11:00:00', 'Active', 'Great apartment match for Mochi!'),
(2, '2026-11-10 11:05:00', 'Active', 'Available for weekend meet-and-greet.'),
(4, '2026-11-11 15:00:00', 'Active', 'Priya has great experience with Golden Retrievers.'),
(5, '2026-11-11 15:10:00', 'Application Submitted', 'Yard size ideal for a Border Collie.'),
(6, '2026-11-12 10:00:00', 'Application Submitted', 'Oreo is excited to meet Rohan.'),
(7, '2026-08-15 12:00:00', 'Adopted', 'Completed adoption smoothly.'),
(8, '2026-07-01 17:00:00', 'Adopted', 'Rocky settled in wonderfully.'),
(10, '2026-11-15 13:00:00', 'Application Submitted', 'Kabir prepared a quiet bunny enclosure.'),
(13, '2026-08-01 09:30:00', 'Adopted', 'Farm environment is a dream for Max.'),
(14, '2026-11-26 16:00:00', 'Application Submitted', 'Home check scheduled for Daisy.');

-- 8. ADOPTION_APPLICATIONS
INSERT INTO adoption_applications (match_id, application_date, living_situation_notes, reason_for_adoption, approval_status, reviewed_at, reviewer_notes) VALUES
(4, '2026-11-12 09:00:00', 'Independent house with 1200 sq ft fenced yard.', 'Looking for an active running companion.', 'Under Review', '2026-11-13 10:00:00', 'Reference check in progress.'),
(5, '2026-11-13 14:30:00', '2BHK apartment near park, work from home 3 days/week.', 'Want a playful medium dog for daily park walks.', 'Under Review', '2026-11-14 11:15:00', 'Meet-and-greet scheduled.'),
(6, '2026-08-16 10:00:00', 'Quiet 2BHK apartment, no other pets.', 'Looking for an affectionate low-energy companion.', 'Approved', '2026-08-18 15:00:00', 'Approved after home video tour.'),
(7, '2026-07-02 11:20:00', 'House with yard and ramp access.', 'Passionate about caring for senior dogs.', 'Approved', '2026-07-04 16:00:00', 'Excellent experienced adopter.'),
(8, '2026-11-16 12:15:00', 'House with dedicated indoor playpen.', 'Always wanted a gentle rabbit companion.', 'Pending', NULL, NULL),
(9, '2026-08-02 10:00:00', '2-acre fenced farmhouse in Hyderabad.', 'Experienced dog handler wanting a loyal companion.', 'Approved', '2026-08-04 14:00:00', 'Approved immediately after verification.'),
(10, '2026-11-27 09:45:00', 'Spacious farm with shaded kennel and indoor access.', 'Adding a second gentle dog to the household.', 'Under Review', '2026-11-28 12:00:00', 'Veterinary reference verified.');

-- 9. ADOPTIONS (Completed adoptions for Approved applications)
INSERT INTO adoptions (application_id, adoption_date, final_fee_paid, contract_signed, follow_up_date) VALUES
(3, '2026-08-20', 2000.00, TRUE, '2026-09-20'),
(4, '2026-07-06', 500.00, TRUE, '2026-08-06'),
(6, '2026-08-07', 1500.00, TRUE, '2026-09-07');

-- 10. REVIEWS (Post-adoption reviews)
INSERT INTO reviews (adoption_id, rating, review_title, review_comment, created_at) VALUES
(1, 5, 'Seamless and caring process!', 'Happy Tails Rescue guided us through every medical detail. Pip is thriving!', '2026-09-05 18:00:00'),
(2, 5, 'Wonderful foster team', 'Green Meadows took great care of Rocky and shared all his supplement instructions.', '2026-07-25 14:30:00'),
(3, 4, 'Great match for our farm', 'Max adjusted on day one. Follow-up documentation was clear and helpful.', '2026-08-25 10:00:00');
