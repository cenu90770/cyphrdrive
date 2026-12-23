-- ============================================================================
-- CyphrDrive(R) Databses - Complete Multi-Tenant Seed Data
-- ============================================================================

-- 1. Insert Subscribed Rental Agencies (Tenants)
INSERT INTO agencies (id, name, code, tax_id, contact_email, contact_phone, subscription_plan, subscription_status, max_vehicles, platform_commission_pct)
VALUES 
(
  'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a01',
  'Europcar Tunisia',
  'EUROPCAR-TN',
  'MF-1428599/A',
  'management@europcar.com.tn',
  '+216 71 888 222',
  'GROWTH',
  'ACTIVE',
  50,
  3.50
),
(
  'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a02',
  'Sixt Tunisia',
  'SIXT-TN',
  'MF-0984512/B',
  'director@sixt.com.tn',
  '+216 71 777 333',
  'ENTERPRISE',
  'ACTIVE',
  100,
  2.75
)
ON CONFLICT (code) DO NOTHING;

-- 2. Insert Regional Agency Branches (Linked to Europcar Tunisia)
INSERT INTO branches (id, agency_id, name, code, address, city, country, location, contact_phone, contact_email, capacity, status)
VALUES 
(
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a01',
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
    'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a01',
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
)
ON CONFLICT (code) DO NOTHING;

-- 3. Insert Users across all platform roles
INSERT INTO users (id, email, phone_number, password_hash, first_name, last_name, role, kyc_status, mfa_enabled)
VALUES
(
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a01',
    'superadmin@cyphrdrive.io',
    '+216 70 000 001',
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
    '+216 71 100 201',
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
    '+216 26 233 421',
    '$argon2id$v=19$m=65536,t=3,p=4$qV9u5Z+fR7N3Y+l/aA1B1Q$9+rS+y9o/9V2N9P9Q0R1S2T3U4V5W6X7Y8Z9a0b1c2d',
    'Mohammed',
    'Ben Romdhane',
    'RENTER',
    'VERIFIED',
    FALSE
),
(
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a04',
    'customer.unverified@gmail.com',
    '+216 21 000 004',
    '$argon2id$v=19$m=65536,t=3,p=4$qV9u5Z+fR7N3Y+l/aA1B1Q$9+rS+y9o/9V2N9P9Q0R1S2T3U4V5W6X7Y8Z9a0b1c2d',
    'Jan',
    'Mueller',
    'RENTER',
    'UNVERIFIED',
    FALSE
)
ON CONFLICT (email) DO NOTHING;

-- 4. Assign Admins & Managers to Primary Branch Hub
INSERT INTO fleet_admin_branches (user_id, branch_id)
VALUES 
('b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a02', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'),
('b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a09', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11')
ON CONFLICT (user_id, branch_id) DO NOTHING;

-- 5. Seed Global Master Vehicle Catalog (OEM Repository)
INSERT INTO master_vehicle_catalog (make, model, category, transmission, fuel_type, power, cylinders, door_count, seats, studio_photo_url, suggested_daily_rate)
VALUES
('Kia', 'Picanto', 'Compact', 'Manual gearbox', 'Petrol', '63 kW (86 hp)', 4, '4/5', 5, 'http://localhost:3000/assets/vehicles/kia-picanto.png', 89.99),
('Suzuki', 'Baleno', 'Compact', 'Manual gearbox', 'Petrol', '66 kW (90 hp)', 4, '4/5', 5, 'http://localhost:3000/assets/vehicles/suzuki-baleno.png', 199.99),
('MG', 'ZS', 'SUV', 'Automatic', 'Petrol', '84 kW (114 hp)', 4, '5', 5, 'http://localhost:3000/assets/vehicles/mg-zs.png', 139.99),
('BMW', 'i4 eDrive40', 'Electric Sedan', 'Automatic', 'Electric', '250 kW (340 hp)', 0, '4/5', 5, 'http://localhost:3000/assets/vehicles/bmw-i4.png', 240.00),
('Audi', 'Q5 Sportback', 'SUV', 'Automatic', 'Diesel', '150 kW (204 hp)', 4, '5', 5, 'http://localhost:3000/assets/vehicles/audi-q5.png', 220.00),
('Volkswagen', 'Golf 8 Life', 'Compact', 'Manual gearbox', 'Petrol', '96 kW (131 hp)', 4, '4/5', 5, 'http://localhost:3000/assets/vehicles/volkswagen-golf-8-life.png', 159.00)
ON CONFLICT (make, model) DO NOTHING;

-- 6. Seed Notifications (4 Unread Notifications)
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

-- 7. Seed Initial Audit Logs
INSERT INTO audit_logs (actor_id, actor_role, action, resource_type, resource_id, ip_address, changes, recorded_at)
VALUES
(
  'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a01',
  'SUPER_ADMIN',
  'ONBOARD_AGENCY_TENANT',
  'AGENCY',
  'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a01',
  '197.1.14.88',
  '{"name": "Europcar Tunisia", "plan": "GROWTH", "commission": 3.50, "status": "ACTIVE"}'::jsonb,
  NOW() - INTERVAL '15 minutes'
),
(
  'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a09',
  'AGENCY_MANAGER',
  'VEHICLE_ONBOARDED',
  'VEHICLE',
  'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a01',
  '197.1.22.45',
  '{"brand": "Kia", "model": "Picanto", "ref": "KP005", "plate": "256 تونس 8331", "rate": 89.99}'::jsonb,
  NOW() - INTERVAL '40 minutes'
),
(
  'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a02',
  'FLEET_ADMIN',
  'ADMIN_MANUAL_BOOKING',
  'BOOKING',
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  '197.1.30.12',
  '{"bookingReference": "934566", "customer": "benromdhanemed@gmail.com", "total": 2999.85, "status": "CONFIRMED"}'::jsonb,
  NOW() - INTERVAL '2 hours'
);