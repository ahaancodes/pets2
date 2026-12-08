const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { pool, useMysql, dbEngine } = require('./db');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------------------------------------------------------------------------
// Predefined Read-Only SQL Queries for the DBMS Viva Explorer (Q1 - Q19)
// ---------------------------------------------------------------------------
const DBMS_QUERIES = [
  {
    id: 'Q1',
    title: 'Q1. Basic SELECT — All Registered Adopters',
    category: 'Basic SELECT',
    sql: `SELECT user_id, full_name, city, state, home_type, experience_level, preferred_species
FROM users;`
  },
  {
    id: 'Q2',
    title: 'Q2. WHERE & ORDER BY — Available Pets by Lowest Fee',
    category: 'WHERE & ORDER BY',
    sql: `SELECT pet_id, pet_name, age_months, gender, adoption_fee, status
FROM pets
WHERE status = 'Available'
ORDER BY adoption_fee ASC, age_months ASC;`
  },
  {
    id: 'Q3',
    title: 'Q3. DISTINCT — Unique Cities of Verified Shelters',
    category: 'DISTINCT',
    sql: `SELECT DISTINCT city, state
FROM shelters
WHERE verified = TRUE
ORDER BY city;`
  },
  {
    id: 'Q4',
    title: 'Q4. Aggregate Functions — Adoption Fee & Pet Count Stats',
    category: 'Aggregates',
    sql: `SELECT
    COUNT(*) AS total_pets,
    ROUND(AVG(adoption_fee), 2) AS avg_fee,
    MIN(adoption_fee) AS min_fee,
    MAX(adoption_fee) AS max_fee,
    SUM(CASE WHEN status = 'Available' THEN 1 ELSE 0 END) AS available_pets
FROM pets;`
  },
  {
    id: 'Q5',
    title: 'Q5. INNER JOIN (3 Tables) — Available Pets with Breed & Shelter',
    category: 'INNER JOIN',
    sql: `SELECT
    p.pet_id, p.pet_name, pb.species, pb.breed_name, pb.size_category,
    p.age_months, p.adoption_fee, s.shelter_name, s.city
FROM pets p
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
INNER JOIN shelters s ON p.shelter_id = s.shelter_id
WHERE p.status = 'Available'
ORDER BY p.pet_id;`
  },
  {
    id: 'Q6',
    title: 'Q6. 1:1 Medical Join — Vaccinated & Microchipped Pets',
    category: '1:1 Relationship',
    sql: `SELECT
    p.pet_name, pb.species, pm.vaccinated, pm.neutered_spayed,
    pm.microchipped, pm.last_checkup_date, pm.vet_name
FROM pets p
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
INNER JOIN pet_medical_records pm ON p.pet_id = pm.pet_id
WHERE pm.vaccinated = TRUE AND pm.microchipped = TRUE
ORDER BY pm.last_checkup_date DESC;`
  },
  {
    id: 'Q7',
    title: 'Q7. GROUP BY & HAVING — Shelters with 2+ Listed Pets',
    category: 'GROUP BY & HAVING',
    sql: `SELECT
    s.shelter_name, s.city,
    COUNT(p.pet_id) AS pet_count,
    ROUND(AVG(p.adoption_fee), 2) AS avg_shelter_fee
FROM shelters s
INNER JOIN pets p ON s.shelter_id = p.shelter_id
GROUP BY s.shelter_id, s.shelter_name, s.city
HAVING COUNT(p.pet_id) >= 2
ORDER BY pet_count DESC;`
  },
  {
    id: 'Q8',
    title: 'Q8. Swipe Popularity — Likes vs Passes per Pet',
    category: 'LEFT JOIN & SUM',
    sql: `SELECT
    p.pet_name, pb.species,
    COUNT(sw.swipe_id) AS total_swipes,
    SUM(CASE WHEN sw.action IN ('Like', 'SuperLike') THEN 1 ELSE 0 END) AS positive_swipes,
    SUM(CASE WHEN sw.action = 'Pass' THEN 1 ELSE 0 END) AS pass_swipes
FROM pets p
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
LEFT JOIN swipes sw ON p.pet_id = sw.pet_id
GROUP BY p.pet_id, p.pet_name, pb.species
ORDER BY positive_swipes DESC, total_swipes DESC;`
  },
  {
    id: 'Q9',
    title: 'Q9. LEFT JOIN — Pets Never Swiped On Yet',
    category: 'LEFT JOIN',
    sql: `SELECT p.pet_id, p.pet_name, pb.species, pb.breed_name, p.status
FROM pets p
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
LEFT JOIN swipes sw ON p.pet_id = sw.pet_id
WHERE sw.swipe_id IS NULL;`
  },
  {
    id: 'Q10',
    title: 'Q10. Multi-Table JOIN (5 Tables) — All Matches Details',
    category: 'Multi-Table JOIN',
    sql: `SELECT
    m.match_id, u.full_name AS adopter_name, u.city AS adopter_city,
    p.pet_name, pb.species, sw.action AS swipe_type, m.match_status, m.matched_at
FROM matches m
INNER JOIN swipes sw ON m.swipe_id = sw.swipe_id
INNER JOIN users u ON sw.user_id = u.user_id
INNER JOIN pets p ON sw.pet_id = p.pet_id
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
ORDER BY m.matched_at DESC;`
  },
  {
    id: 'Q11',
    title: 'Q11. Multi-Table JOIN (8 Tables) — Full Adoption Pipeline',
    category: 'Multi-Table JOIN',
    sql: `SELECT
    aa.application_id, u.full_name AS applicant, p.pet_name, pb.breed_name,
    s.shelter_name, aa.approval_status, aa.application_date, ad.adoption_date, ad.final_fee_paid
FROM adoption_applications aa
INNER JOIN matches m ON aa.match_id = m.match_id
INNER JOIN swipes sw ON m.swipe_id = sw.swipe_id
INNER JOIN users u ON sw.user_id = u.user_id
INNER JOIN pets p ON sw.pet_id = p.pet_id
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
INNER JOIN shelters s ON p.shelter_id = s.shelter_id
LEFT JOIN adoptions ad ON aa.application_id = ad.application_id
ORDER BY aa.application_date DESC;`
  },
  {
    id: 'Q12',
    title: 'Q12. Shelter Ratings & Revenue Aggregation',
    category: 'Aggregates & JOIN',
    sql: `SELECT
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
ORDER BY avg_rating DESC;`
  },
  {
    id: 'Q13',
    title: 'Q13. Scalar Subquery — Pets Above Average Adoption Fee',
    category: 'Subquery',
    sql: `SELECT p.pet_id, p.pet_name, pb.species, p.adoption_fee
FROM pets p
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
WHERE p.adoption_fee > (SELECT AVG(adoption_fee) FROM pets)
ORDER BY p.adoption_fee DESC;`
  },
  {
    id: 'Q14',
    title: 'Q14. IN Subquery — Users With Adoption Applications',
    category: 'Subquery',
    sql: `SELECT user_id, full_name, email, city
FROM users
WHERE user_id IN (
    SELECT DISTINCT sw.user_id
    FROM swipes sw
    INNER JOIN matches m ON sw.swipe_id = m.swipe_id
    INNER JOIN adoption_applications aa ON m.match_id = aa.match_id
);`
  },
  {
    id: 'Q15',
    title: 'Q15. NOT EXISTS — Available Pets With No Active Applications',
    category: 'Subquery',
    sql: `SELECT p.pet_id, p.pet_name, pb.species, pb.breed_name, p.adoption_fee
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
  );`
  },
  {
    id: 'Q16',
    title: 'Q16. Correlated Subquery — Likes vs Passes per Adopter',
    category: 'Correlated Subquery',
    sql: `SELECT
    u.user_id,
    u.full_name,
    (SELECT COUNT(*) FROM swipes s1 WHERE s1.user_id = u.user_id AND s1.action IN ('Like', 'SuperLike')) AS total_likes,
    (SELECT COUNT(*) FROM swipes s2 WHERE s2.user_id = u.user_id AND s2.action = 'Pass') AS total_passes
FROM users u
ORDER BY total_likes DESC;`
  },
  {
    id: 'Q17',
    title: 'Q17. Species Popularity Report (GROUP BY + HAVING)',
    category: 'GROUP BY & HAVING',
    sql: `SELECT
    pb.species,
    COUNT(DISTINCT p.pet_id) AS listed_pets,
    COUNT(sw.swipe_id) AS total_swipes,
    SUM(CASE WHEN sw.action = 'SuperLike' THEN 1 ELSE 0 END) AS superlikes
FROM pet_breeds pb
INNER JOIN pets p ON pb.breed_id = p.breed_id
LEFT JOIN swipes sw ON p.pet_id = sw.pet_id
GROUP BY pb.species
HAVING COUNT(DISTINCT p.pet_id) >= 1
ORDER BY total_swipes DESC;`
  },
  {
    id: 'Q18',
    title: 'Q18. Pets With Special Needs or Unneutered Status',
    category: 'Operational Query',
    sql: `SELECT
    p.pet_id, p.pet_name, pb.species, pm.neutered_spayed, pm.special_needs, pm.health_notes
FROM pets p
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
INNER JOIN pet_medical_records pm ON p.pet_id = pm.pet_id
WHERE pm.special_needs IS NOT NULL OR pm.neutered_spayed = FALSE;`
  },
  {
    id: 'Q19',
    title: 'Q19. Completed Adoptions & Adopter Reviews',
    category: 'Multi-Table JOIN',
    sql: `SELECT
    ad.adoption_id, ad.adoption_date, u.full_name AS adopter_name, p.pet_name,
    pb.breed_name, s.shelter_name, ad.final_fee_paid, r.rating, r.review_title
FROM adoptions ad
INNER JOIN adoption_applications aa ON ad.application_id = aa.application_id
INNER JOIN matches m ON aa.match_id = m.match_id
INNER JOIN swipes sw ON m.swipe_id = sw.swipe_id
INNER JOIN users u ON sw.user_id = u.user_id
INNER JOIN pets p ON sw.pet_id = p.pet_id
INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
INNER JOIN shelters s ON p.shelter_id = s.shelter_id
LEFT JOIN reviews r ON ad.adoption_id = r.adoption_id
ORDER BY ad.adoption_date DESC;`
  }
];

// ---------------------------------------------------------------------------
// Health & Overview Stats
// ---------------------------------------------------------------------------
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, server: 'up', database: 'connected', engine: dbEngine });
  } catch (err) {
    res.json({ ok: false, server: 'up', database: 'disconnected', engine: dbEngine, error: err.message });
  }
});

app.get('/api/stats', async (req, res) => {
  try {
    const [[counts]] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM users) AS totalUsers,
        (SELECT COUNT(*) FROM shelters) AS totalShelters,
        (SELECT COUNT(*) FROM pets) AS totalPets,
        (SELECT COUNT(*) FROM pets WHERE status = 'Available') AS availablePets,
        (SELECT COUNT(*) FROM matches) AS totalMatches,
        (SELECT COUNT(*) FROM adoption_applications WHERE approval_status IN ('Pending', 'Under Review')) AS pendingApplications,
        (SELECT COUNT(*) FROM adoptions) AS completedAdoptions,
        (SELECT ROUND(AVG(rating), 1) FROM reviews) AS avgRating
    `);
    res.json(counts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// Users CRUD
// ---------------------------------------------------------------------------
app.get('/api/users', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM users ORDER BY user_id ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const { full_name, email, phone, city, state, home_type, has_yard, experience_level, preferred_species, bio } = req.body;
    const [result] = await pool.query(
      `INSERT INTO users (full_name, email, phone, city, state, home_type, has_yard, experience_level, preferred_species, bio)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [full_name, email, phone, city, state, home_type || 'Apartment', Boolean(has_yard), experience_level || 'First-Time', preferred_species || 'Any', bio || null]
    );
    const [[created]] = await pool.query('SELECT * FROM users WHERE user_id = ?', [result.insertId]);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/users/:id', async (req, res) => {
  try {
    const { full_name, email, phone, city, state, home_type, has_yard, experience_level, preferred_species, bio } = req.body;
    await pool.query(
      `UPDATE users SET full_name=?, email=?, phone=?, city=?, state=?, home_type=?, has_yard=?, experience_level=?, preferred_species=?, bio=?
       WHERE user_id = ?`,
      [full_name, email, phone, city, state, home_type, Boolean(has_yard), experience_level, preferred_species, bio || null, req.params.id]
    );
    const [[updated]] = await pool.query('SELECT * FROM users WHERE user_id = ?', [req.params.id]);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/users/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM users WHERE user_id = ?', [req.params.id]);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// Shelters & Breeds
// ---------------------------------------------------------------------------
app.get('/api/shelters', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT s.*, COUNT(p.pet_id) AS pet_count
      FROM shelters s
      LEFT JOIN pets p ON s.shelter_id = p.shelter_id
      GROUP BY s.shelter_id
      ORDER BY s.shelter_id ASC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/shelters', async (req, res) => {
  try {
    const { shelter_name, owner_type, contact_name, email, phone, city, state, verified } = req.body;
    const [result] = await pool.query(
      `INSERT INTO shelters (shelter_name, owner_type, contact_name, email, phone, city, state, verified)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [shelter_name, owner_type || 'Shelter', contact_name, email, phone, city, state, verified !== false]
    );
    const [[created]] = await pool.query('SELECT * FROM shelters WHERE shelter_id = ?', [result.insertId]);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/breeds', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM pet_breeds ORDER BY species, breed_name');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// Pets + 1:1 Medical Records CRUD (with Transactions)
// ---------------------------------------------------------------------------
app.get('/api/pets', async (req, res) => {
  try {
    const { species, size, status, search } = req.query;
    const conditions = [];
    const params = [];

    if (species && species !== 'All') {
      conditions.push('pb.species = ?');
      params.push(species);
    }
    if (size && size !== 'All') {
      conditions.push('pb.size_category = ?');
      params.push(size);
    }
    if (status && status !== 'All') {
      conditions.push('p.status = ?');
      params.push(status);
    }
    if (search && search.trim()) {
      conditions.push('(p.pet_name LIKE ? OR pb.breed_name LIKE ? OR s.city LIKE ? OR s.shelter_name LIKE ?)');
      const term = `%${search.trim()}%`;
      params.push(term, term, term, term);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT
        p.*, pb.species, pb.breed_name, pb.size_category, pb.temperament, pb.care_level,
        s.shelter_name, s.owner_type, s.city AS shelter_city, s.state AS shelter_state,
        pm.vaccinated, pm.neutered_spayed, pm.microchipped, pm.last_checkup_date,
        pm.vet_name, pm.health_notes, pm.special_needs
       FROM pets p
       INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
       INNER JOIN shelters s ON p.shelter_id = s.shelter_id
       LEFT JOIN pet_medical_records pm ON p.pet_id = pm.pet_id
       ${whereClause}
       ORDER BY p.pet_id DESC`,
      params
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/pets', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const {
      shelter_id, breed_id, pet_name, age_months, gender, color, weight_kg,
      adoption_fee, good_with_kids, good_with_pets, status, description, photo_url,
      vaccinated, neutered_spayed, microchipped, last_checkup_date, vet_name, health_notes, special_needs
    } = req.body;

    await conn.beginTransaction();

    const [petRes] = await conn.query(
      `INSERT INTO pets (shelter_id, breed_id, pet_name, age_months, gender, color, weight_kg, adoption_fee, good_with_kids, good_with_pets, status, description, photo_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(shelter_id), Number(breed_id), pet_name, Number(age_months), gender || 'Male',
        color || 'Mixed', Number(weight_kg), Number(adoption_fee || 0),
        good_with_kids !== false, good_with_pets !== false, status || 'Available',
        description || null, photo_url || null
      ]
    );

    const newPetId = petRes.insertId;
    await conn.query(
      `INSERT INTO pet_medical_records (pet_id, vaccinated, neutered_spayed, microchipped, last_checkup_date, vet_name, health_notes, special_needs)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newPetId, Boolean(vaccinated), Boolean(neutered_spayed), Boolean(microchipped),
        last_checkup_date || null, vet_name || null, health_notes || null, special_needs || null
      ]
    );

    await conn.commit();
    res.status(201).json({ pet_id: newPetId, message: 'Pet and medical record created.' });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ error: err.message });
  } finally {
    conn.release();
  }
});

app.put('/api/pets/:id', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const petId = Number(req.params.id);
    const {
      shelter_id, breed_id, pet_name, age_months, gender, color, weight_kg,
      adoption_fee, good_with_kids, good_with_pets, status, description,
      vaccinated, neutered_spayed, microchipped, last_checkup_date, vet_name, health_notes, special_needs
    } = req.body;

    await conn.beginTransaction();

    await conn.query(
      `UPDATE pets SET shelter_id=?, breed_id=?, pet_name=?, age_months=?, gender=?, color=?, weight_kg=?, adoption_fee=?, good_with_kids=?, good_with_pets=?, status=?, description=?
       WHERE pet_id = ?`,
      [
        Number(shelter_id), Number(breed_id), pet_name, Number(age_months), gender, color,
        Number(weight_kg), Number(adoption_fee), Boolean(good_with_kids), Boolean(good_with_pets),
        status, description || null, petId
      ]
    );

    const [[existingMed]] = await conn.query(
      'SELECT record_id FROM pet_medical_records WHERE pet_id = ?',
      [petId]
    );

    if (existingMed) {
      await conn.query(
        `UPDATE pet_medical_records
         SET vaccinated=?, neutered_spayed=?, microchipped=?, last_checkup_date=?, vet_name=?, health_notes=?, special_needs=?
         WHERE pet_id = ?`,
        [
          Boolean(vaccinated), Boolean(neutered_spayed), Boolean(microchipped),
          last_checkup_date || null, vet_name || null, health_notes || null, special_needs || null, petId
        ]
      );
    } else {
      await conn.query(
        `INSERT INTO pet_medical_records (pet_id, vaccinated, neutered_spayed, microchipped, last_checkup_date, vet_name, health_notes, special_needs)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          petId, Boolean(vaccinated), Boolean(neutered_spayed), Boolean(microchipped),
          last_checkup_date || null, vet_name || null, health_notes || null, special_needs || null
        ]
      );
    }

    await conn.commit();
    res.json({ updated: true });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ error: err.message });
  } finally {
    conn.release();
  }
});

app.delete('/api/pets/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM pets WHERE pet_id = ?', [req.params.id]);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// Discover Deck & Swiping (Creates Match on Like/SuperLike)
// ---------------------------------------------------------------------------
app.get('/api/discover/:userId', async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const { species, size } = req.query;
    const conditions = [`p.status = 'Available'`, `sw.swipe_id IS NULL`];
    const params = [userId];

    if (species && species !== 'All') {
      conditions.push('pb.species = ?');
      params.push(species);
    }
    if (size && size !== 'All') {
      conditions.push('pb.size_category = ?');
      params.push(size);
    }

    const [rows] = await pool.query(
      `SELECT
        p.*, pb.species, pb.breed_name, pb.size_category, pb.temperament, pb.care_level,
        s.shelter_name, s.city AS shelter_city, s.state AS shelter_state, s.verified AS shelter_verified,
        pm.vaccinated, pm.neutered_spayed, pm.microchipped, pm.health_notes, pm.special_needs
       FROM pets p
       INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
       INNER JOIN shelters s ON p.shelter_id = s.shelter_id
       LEFT JOIN pet_medical_records pm ON p.pet_id = pm.pet_id
       LEFT JOIN swipes sw ON p.pet_id = sw.pet_id AND sw.user_id = ?
       WHERE ${conditions.join(' AND ')}
       ORDER BY p.pet_id ASC`,
      params
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/swipes', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { user_id, pet_id, action } = req.body;
    if (!['Like', 'SuperLike', 'Pass'].includes(action)) {
      return res.status(400).json({ error: 'Invalid swipe action.' });
    }

    await conn.beginTransaction();

    const [[existingSwipe]] = await conn.query(
      'SELECT swipe_id FROM swipes WHERE user_id = ? AND pet_id = ?',
      [Number(user_id), Number(pet_id)]
    );

    if (existingSwipe) {
      await conn.query(
        'UPDATE swipes SET action = ?, swiped_at = CURRENT_TIMESTAMP WHERE swipe_id = ?',
        [action, existingSwipe.swipe_id]
      );
    } else {
      await conn.query(
        'INSERT INTO swipes (user_id, pet_id, action, swiped_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)',
        [Number(user_id), Number(pet_id), action]
      );
    }

    const [[swipeRow]] = await conn.query(
      'SELECT * FROM swipes WHERE user_id = ? AND pet_id = ?',
      [Number(user_id), Number(pet_id)]
    );

    let isMatch = false;
    let matchRow = null;

    if (action === 'Like' || action === 'SuperLike') {
      const [[existingMatch]] = await conn.query(
        'SELECT * FROM matches WHERE swipe_id = ?',
        [swipeRow.swipe_id]
      );
      if (!existingMatch) {
        const note = action === 'SuperLike'
          ? 'Priority SuperLike match! Shelter notified for immediate meet-and-greet.'
          : 'Matched based on adopter profile and pet availability.';
        const [matchRes] = await conn.query(
          `INSERT INTO matches (swipe_id, match_status, shelter_notes) VALUES (?, 'Active', ?)`,
          [swipeRow.swipe_id, note]
        );
        const [[createdMatch]] = await conn.query('SELECT * FROM matches WHERE match_id = ?', [matchRes.insertId]);
        matchRow = createdMatch;
      } else {
        matchRow = existingMatch;
      }
      isMatch = true;
    }

    await conn.commit();
    res.status(201).json({ swipe: swipeRow, isMatch, match: matchRow });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ error: err.message });
  } finally {
    conn.release();
  }
});

app.delete('/api/swipes/:userId/passes', async (req, res) => {
  try {
    const [result] = await pool.query(
      `DELETE FROM swipes WHERE user_id = ? AND action = 'Pass'`,
      [Number(req.params.userId)]
    );
    res.json({ clearedPasses: result.affectedRows });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// Matches & Adoption Applications (with ACID Transaction Approval)
// ---------------------------------------------------------------------------
app.get('/api/matches', async (req, res) => {
  try {
    const { user_id } = req.query;
    const whereClause = user_id ? 'WHERE sw.user_id = ?' : '';
    const params = user_id ? [Number(user_id)] : [];

    const [rows] = await pool.query(
      `SELECT
        m.match_id, m.matched_at, m.match_status, m.shelter_notes,
        sw.swipe_id, sw.action AS swipe_action,
        u.user_id, u.full_name AS adopter_name, u.city AS adopter_city, u.home_type,
        p.pet_id, p.pet_name, p.age_months, p.adoption_fee, p.status AS pet_status,
        pb.species, pb.breed_name,
        s.shelter_name, s.city AS shelter_city,
        aa.application_id, aa.approval_status
       FROM matches m
       INNER JOIN swipes sw ON m.swipe_id = sw.swipe_id
       INNER JOIN users u ON sw.user_id = u.user_id
       INNER JOIN pets p ON sw.pet_id = p.pet_id
       INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
       INNER JOIN shelters s ON p.shelter_id = s.shelter_id
       LEFT JOIN adoption_applications aa ON m.match_id = aa.match_id
       ${whereClause}
       ORDER BY m.matched_at DESC`,
      params
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/applications', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        aa.*,
        m.match_status,
        u.user_id, u.full_name AS applicant_name, u.email AS applicant_email, u.city AS applicant_city, u.home_type,
        p.pet_id, p.pet_name, p.adoption_fee, p.status AS pet_status,
        pb.species, pb.breed_name,
        s.shelter_name,
        ad.adoption_id, ad.adoption_date, ad.final_fee_paid
      FROM adoption_applications aa
      INNER JOIN matches m ON aa.match_id = m.match_id
      INNER JOIN swipes sw ON m.swipe_id = sw.swipe_id
      INNER JOIN users u ON sw.user_id = u.user_id
      INNER JOIN pets p ON sw.pet_id = p.pet_id
      INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
      INNER JOIN shelters s ON p.shelter_id = s.shelter_id
      LEFT JOIN adoptions ad ON aa.application_id = ad.application_id
      ORDER BY aa.application_date DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/applications', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { match_id, living_situation_notes, reason_for_adoption } = req.body;

    await conn.beginTransaction();

    const [[matchInfo]] = await conn.query(
      `SELECT m.match_id, p.pet_id, p.status AS pet_status
       FROM matches m
       INNER JOIN swipes sw ON m.swipe_id = sw.swipe_id
       INNER JOIN pets p ON sw.pet_id = p.pet_id
       WHERE m.match_id = ?`,
      [Number(match_id)]
    );

    if (!matchInfo) {
      throw new Error('Match not found.');
    }
    if (matchInfo.pet_status === 'Adopted') {
      throw new Error('This pet has already been adopted.');
    }

    const [appRes] = await conn.query(
      `INSERT INTO adoption_applications (match_id, living_situation_notes, reason_for_adoption, approval_status)
       VALUES (?, ?, ?, 'Pending')`,
      [Number(match_id), living_situation_notes, reason_for_adoption]
    );

    await conn.query(
      `UPDATE matches SET match_status = 'Application Submitted' WHERE match_id = ?`,
      [Number(match_id)]
    );

    await conn.query(
      `UPDATE pets SET status = 'Pending' WHERE pet_id = ? AND status = 'Available'`,
      [matchInfo.pet_id]
    );

    await conn.commit();
    res.status(201).json({ application_id: appRes.insertId, message: 'Adoption application submitted!' });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// ACID Transaction: Approve Application -> Insert Adoption -> Mark Pet & Match Adopted
app.post('/api/applications/:id/approve', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const applicationId = Number(req.params.id);
    const { final_fee_paid, reviewer_notes } = req.body;

    await conn.beginTransaction();

    const [[appInfo]] = await conn.query(
      `SELECT aa.application_id, aa.approval_status, m.match_id, p.pet_id, p.adoption_fee, p.status AS pet_status
       FROM adoption_applications aa
       INNER JOIN matches m ON aa.match_id = m.match_id
       INNER JOIN swipes sw ON m.swipe_id = sw.swipe_id
       INNER JOIN pets p ON sw.pet_id = p.pet_id
       WHERE aa.application_id = ?
       FOR UPDATE`,
      [applicationId]
    );

    if (!appInfo) throw new Error('Application not found.');
    if (appInfo.approval_status === 'Approved') throw new Error('Application is already approved.');
    if (appInfo.pet_status === 'Adopted') throw new Error('Pet is already adopted.');

    const feePaid = final_fee_paid !== undefined && final_fee_paid !== ''
      ? Number(final_fee_paid)
      : Number(appInfo.adoption_fee);

    await conn.query(
      `UPDATE adoption_applications
       SET approval_status = 'Approved', reviewed_at = NOW(), reviewer_notes = ?
       WHERE application_id = ?`,
      [reviewer_notes || 'Approved via shelter portal.', applicationId]
    );

    const today = new Date();
    const followUp = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
    const adoptionDateStr = today.toISOString().slice(0, 10);
    const followUpDateStr = followUp.toISOString().slice(0, 10);

    const [adoptRes] = await conn.query(
      `INSERT INTO adoptions (application_id, adoption_date, final_fee_paid, contract_signed, follow_up_date)
       VALUES (?, ?, ?, TRUE, ?)`,
      [applicationId, adoptionDateStr, feePaid, followUpDateStr]
    );

    await conn.query(`UPDATE pets SET status = 'Adopted' WHERE pet_id = ?`, [appInfo.pet_id]);
    await conn.query(`UPDATE matches SET match_status = 'Adopted' WHERE match_id = ?`, [appInfo.match_id]);

    await conn.commit();
    res.json({
      committed: true,
      adoption_id: adoptRes.insertId,
      message: 'Transaction committed: Application approved, adoption recorded, pet & match updated to Adopted.'
    });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ error: err.message });
  } finally {
    conn.release();
  }
});

app.post('/api/applications/:id/reject', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const applicationId = Number(req.params.id);
    const { reviewer_notes } = req.body;

    await conn.beginTransaction();

    const [[appInfo]] = await conn.query(
      `SELECT aa.application_id, m.match_id, p.pet_id
       FROM adoption_applications aa
       INNER JOIN matches m ON aa.match_id = m.match_id
       INNER JOIN swipes sw ON m.swipe_id = sw.swipe_id
       INNER JOIN pets p ON sw.pet_id = p.pet_id
       WHERE aa.application_id = ?`,
      [applicationId]
    );

    if (!appInfo) throw new Error('Application not found.');

    await conn.query(
      `UPDATE adoption_applications
       SET approval_status = 'Rejected', reviewed_at = NOW(), reviewer_notes = ?
       WHERE application_id = ?`,
      [reviewer_notes || 'Not a match at this time.', applicationId]
    );

    await conn.query(`UPDATE matches SET match_status = 'Archived' WHERE match_id = ?`, [appInfo.match_id]);

    const [[otherPending]] = await conn.query(
      `SELECT COUNT(*) AS cnt
       FROM adoption_applications aa
       INNER JOIN matches m ON aa.match_id = m.match_id
       INNER JOIN swipes sw ON m.swipe_id = sw.swipe_id
       WHERE sw.pet_id = ? AND aa.approval_status IN ('Pending', 'Under Review', 'Approved')`,
      [appInfo.pet_id]
    );

    if (otherPending.cnt === 0) {
      await conn.query(`UPDATE pets SET status = 'Available' WHERE pet_id = ? AND status = 'Pending'`, [appInfo.pet_id]);
    }

    await conn.commit();
    res.json({ rejected: true });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// ---------------------------------------------------------------------------
// Adoptions & Reviews
// ---------------------------------------------------------------------------
app.get('/api/adoptions', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        ad.*,
        u.full_name AS adopter_name, u.city AS adopter_city,
        p.pet_name, pb.species, pb.breed_name,
        s.shelter_name,
        r.review_id, r.rating, r.review_title, r.review_comment, r.created_at AS review_date
      FROM adoptions ad
      INNER JOIN adoption_applications aa ON ad.application_id = aa.application_id
      INNER JOIN matches m ON aa.match_id = m.match_id
      INNER JOIN swipes sw ON m.swipe_id = sw.swipe_id
      INNER JOIN users u ON sw.user_id = u.user_id
      INNER JOIN pets p ON sw.pet_id = p.pet_id
      INNER JOIN pet_breeds pb ON p.breed_id = pb.breed_id
      INNER JOIN shelters s ON p.shelter_id = s.shelter_id
      LEFT JOIN reviews r ON ad.adoption_id = r.adoption_id
      ORDER BY ad.adoption_date DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/reviews', async (req, res) => {
  try {
    const { adoption_id, rating, review_title, review_comment } = req.body;
    const [result] = await pool.query(
      `INSERT INTO reviews (adoption_id, rating, review_title, review_comment)
       VALUES (?, ?, ?, ?)`,
      [Number(adoption_id), Number(rating), review_title, review_comment || null]
    );
    res.status(201).json({ review_id: result.insertId });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// DBMS SQL Query Explorer Endpoints
// ---------------------------------------------------------------------------
app.get('/api/queries', (req, res) => {
  res.json(DBMS_QUERIES);
});

app.post('/api/queries/:id/run', async (req, res) => {
  try {
    const queryDef = DBMS_QUERIES.find((q) => q.id === req.params.id);
    if (!queryDef) {
      return res.status(404).json({ error: 'Query not found.' });
    }
    const start = Date.now();
    const [rows] = await pool.query(queryDef.sql);
    const durationMs = Date.now() - start;
    res.json({ ...queryDef, rowCount: rows.length, durationMs, rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Fallback to index.html for single-page frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ---------------------------------------------------------------------------
// Server Startup (with optional AUTO_INIT_DB for seamless Render deployment)
// ---------------------------------------------------------------------------
async function startServer() {
  if (useMysql && String(process.env.AUTO_INIT_DB || 'true').toLowerCase() !== 'false') {
    try {
      const { ensureDatabaseAndTables } = require('./scripts/initDb');
      await ensureDatabaseAndTables({ reset: false });
    } catch (err) {
      console.error('AUTO_INIT_DB warning:', err.message);
    }
  } else if (!useMysql) {
    // Ensure embedded SQLite database is initialized and seeded on startup
    await pool.query('SELECT 1');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tinder for Pets DBMS server running on http://localhost:${PORT} (engine: ${dbEngine})`);
  });
}

startServer();
