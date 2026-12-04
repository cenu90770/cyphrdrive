-- ============================================================================
-- CyphrDrive(R) Seed Data
-- ============================================================================

-- 1. Insert Branches
INSERT INTO branches (id, name, code, address, city, country, location, contact_phone, contact_email, capacity, status)
VALUES 
(
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Tunis-Carthage Airport Hub',
    'TUN-AIRPORT',
    'Avenue de la République, Zone Fret',
    'Tunis',
    'Tunisia',
    ST_SetSRID(ST_MakePoint(10.2280, 36.8520), 4326),
    '+216 71 100 200',
    'tunis.airport@cyphrdrive.io',
    50,
    'ACTIVE'
),
(
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
    'Sousse Marina Port Hub',
    'SOUSSE-PORT',
    'Route de la Corniche, Port El Kantaoui',
    'Sousse',
    'Tunisia',
    ST_SetSRID(ST_MakePoint(10.5982, 35.8920), 4326),
    '+216 73 888 111',
    'sousse.port@cyphrdrive.io',
    35,
    'ACTIVE'
);

-- 2. Insert Users
-- Passwords are all: 'Password123!' (Pre-hashed using Argon2id)
-- Hash: $argon2id$v=19$m=65536,t=3,p=4$2q6Q... (Simulated placeholder for verification)
INSERT INTO users (id, email, phone_number, password_hash, first_name, last_name, role, kyc_status, mfa_enabled)
VALUES
(
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a01',
    'superadmin@cyphrdrive.io',
    '+491510000001',
    '$argon2id$v=19$m=65536,t=3,p=4$qV9u5Z+fR7N3Y+l/aA1B1Q$9+rS+y9o/9V2N9P9Q0R1S2T3U4V5W6X7Y8Z9a0b1c2d',
    'Alexander',
    'Vance',
    'SUPER_ADMIN',
    'VERIFIED',
    TRUE
),
(
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a09',
    'agency.manager@cyphrdrive.io',
    '+216 71 999 888',
    '$argon2id$v=19$m=65536,t=3,p=4$qV9u5Z+fR7N3Y+l/aA1B1Q$9+rS+y9o/9V2N9P9Q0R1S2T3U4V5W6X7Y8Z9a0b1c2d',
    'Sami',
    'Ben Amor',
    'AGENCY_MANAGER',
    'VERIFIED',
    TRUE
),
(
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a02',
    'fleet.admin@cyphrdrive.io',
    '+491510000002',
    '$argon2id$v=19$m=65536,t=3,p=4$qV9u5Z+fR7N3Y+l/aA1B1Q$9+rS+y9o/9V2N9P9Q0R1S2T3U4V5W6X7Y8Z9a0b1c2d',
    'Marcus',
    'Lindner',
    'FLEET_ADMIN',
    'VERIFIED',
    TRUE
),
(
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a03',
    'customer.verified@gmail.com',
    '+491510000003',
    '$argon2id$v=19$m=65536,t=3,p=4$qV9u5Z+fR7N3Y+l/aA1B1Q$9+rS+y9o/9V2N9P9Q0R1S2T3U4V5W6X7Y8Z9a0b1c2d',
    'Elena',
    'Rostova',
    'RENTER',
    'VERIFIED',
    FALSE
),
(
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a04',
    'customer.unverified@gmail.com',
    '+491510000004',
    '$argon2id$v=19$m=65536,t=3,p=4$qV9u5Z+fR7N3Y+l/aA1B1Q$9+rS+y9o/9V2N9P9Q0R1S2T3U4V5W6X7Y8Z9a0b1c2d',
    'Jan',
    'Mueller',
    'RENTER',
    'UNVERIFIED',
    FALSE
);

-- 3. Assign Fleet Admin to Central Branch (FR-12.1)
INSERT INTO fleet_admin_branches (user_id, branch_id)
VALUES ('b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a02', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11');

-- 4. Insert Vehicles
INSERT INTO vehicles (id, branch_id, reference, vin, license_plate, make, model, year, category, transmission, fuel_type, seating_capacity, status, base_daily_rate, specs)
VALUES
(
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a01',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'BM101',
    'WBA3A5C50DF123456',
    'B-CD-101E',
    'BMW',
    'i4 eDrive40',
    2024,
    'Electric Sedan',
    'AUTOMATIC',
    'ELECTRIC',
    5,
    'AVAILABLE',
    119.00,
    '{"range_km": 590, "horsepower": 340, "battery_kwh": 83.9}'::jsonb
),
(
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a02',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'AQ202',
    'WAUZZZF28MA098765',
    'B-CD-202X',
    'Audi',
    'Q5 Sportback',
    2023,
    'SUV',
    'AUTOMATIC',
    'DIESEL',
    5,
    'AVAILABLE',
    89.00,
    '{"awd": true, "horsepower": 204, "trunk_liters": 510}'::jsonb
),
(
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a03',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12',
    'VG303',
    'WVWZZZCDZPW554433',
    'B-CD-303C',
    'Volkswagen',
    'Golf 8 Life',
    2023,
    'Compact',
    'MANUAL',
    'GASOLINE',
    5,
    'AVAILABLE',
    49.00,
    '{"horsepower": 130, "consumption_l_100km": 5.4}'::jsonb
);

-- 5. Insert Sample Telemetry Seed (FR-11.1)
INSERT INTO telemetry_logs (recorded_at, vehicle_id, location, speed_kmh, battery_level, fuel_level, doors_locked, engine_running, odometer, diagnostic_trouble_codes)
VALUES 
(
    NOW() - INTERVAL '2 minutes',
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a01',
    ST_SetSRID(ST_MakePoint(13.3698, 52.5258), 4326),
    0.0,
    92,
    100,
    TRUE,
    FALSE,
    12450,
    '{}'
);

-- ============================================================================
-- 6. Seed Initial Notifications (4 Unread Notifications)
-- ============================================================================
INSERT INTO notifications (title, message, type, severity, read, resource_id, created_at)
VALUES
(
    'New Booking #934566',
    'Reservation placed for Suzuki Baleno by Mohammed Ben Romdhane.',
    'BOOKING',
    'SUCCESS',
    FALSE,
    '934566',
    NOW() - INTERVAL '5 minutes'
),
(
    '🚨 Critical OBD-II Engine Alert',
    'Engine Coolant Temperature Circuit Low (P0117) detected on MG ZS (MZ008).',
    'TELEMATICS',
    'CRITICAL',
    FALSE,
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a01',
    NOW() - INTERVAL '25 minutes'
),
(
    'Vehicle Return Due Today',
    'Return inspection scheduled for Audi Q5 Sportback (224 TUN 8891) at 10:00 am.',
    'OPERATIONS',
    'WARNING',
    FALSE,
    'AQ202',
    NOW() - INTERVAL '2 hours'
),
(
    'Vehicle Added to Pool',
    'Kia Picanto (KP002) was successfully onboarded by fleet administrator.',
    'SYSTEM',
    'INFO',
    FALSE,
    'KP002',
    NOW() - INTERVAL '4 hours'
);